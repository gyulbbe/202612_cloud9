import { CutOff } from '../data/load'
import type { Side } from '../data/types'
import { KITS } from '../language/en'
import type { Kits } from '../language/parts'
import { RULES, Writer, written } from '../rehearsal'
import { agentOf, MARK } from '../rehearse/written'

/** One thing to do. Lines change places when their time changes, so each has a number of its own. */
export interface Line {
  id: number
  /** The second of the round. Missing for what is put down before it. */
  at?: number
  /** Missing when they only walk. */
  what?: string
  /** As in an address: "c-garage". Missing for wherever they are. */
  place?: string
}

/** What one of the five does: first what they put down, then where they wait, then the round. */
export interface Part {
  agent: string
  setUp: Line[]
  start: string
  orders: Line[]
}

/** A round that somebody is writing. */
export interface Draft {
  map: string
  side: Side
  parts: Part[]
}

/** The number of the line that says where they wait. There is always one. */
export const START = 0
let last = START
const line = (what: Omit<Line, 'id'>): Line => ({ ...what, id: ++last })

/** The voice has no words for what these carry, so they only walk. */
const WALKERS = ['hush', 'iso', 'miks', 'veto', 'waylay']
export const AGENTS = [...Object.keys(KITS), ...WALKERS].toSorted()
export const kitOf = (agent: string): string[] => Object.keys((KITS as Kits)[agent] ?? {})

/** Whom an empty round begins with: agents that many teams bring. */
const FIVE = ['killjoy', 'viper', 'sova', 'omen', 'jett']
const HOME: Record<Side, string> = { attack: 'attacker-spawn', defense: 'defender-spawn' }

const inOrder = (orders: Line[]) => orders.toSorted((a, b) => a.at! - b.at!)

export const empty = (map: string, side: Side, agents: readonly string[] = FIVE): Draft => ({
  map,
  side,
  parts: agents.map((agent) => ({ agent, setUp: [], start: HOME[side], orders: [] })),
})

function read(text: string): Draft {
  const round = written(text)
  if (!round) throw new CutOff()
  const side = round.side as Side
  const parts = round.agents.map((agent, i): Part => {
    const lines = round.lines(i)
    const before = lines.filter((l) => l.at == null)
    return {
      agent: agentOf(agent),
      setUp: before.filter((l) => l.what).map((l) => line({ what: l.what!, place: l.place ?? undefined })),
      // Whoever has no place to wait stays where they put something down last.
      start: (before.findLast((l) => !l.what) ?? before.findLast((l) => l.place))?.place ?? HOME[side],
      // The clock of the game shows whole seconds.
      orders: inOrder(lines.filter((l) => l.at != null).map((l) => line({ at: Math.round(l.at!), what: l.what ?? undefined, place: l.place ?? undefined }))),
    }
  })
  const missing = FIVE.concat(AGENTS).filter((a) => !parts.some((p) => p.agent === a))
  return { map: round.map, side, parts: [...parts, ...empty(round.map, side, missing).parts].slice(0, 5) }
}

/** What an address asks for: a round, or only a map and a side ("lotus.attack") to begin with nothing. Without either it is the [example]. */
export function open(deck: string, example: string): Draft {
  if (!deck) return read(example)
  if (deck.startsWith(MARK)) return read(deck.slice(MARK.length))
  const [map, side] = deck.split('.')
  return empty(map!, side === 'attack' ? side : 'defense')
}

/** The lines that somebody has finished, in the order in which they are written down. A walk needs a place to lead to. */
const finished = ({ setUp, start, orders }: Part): Line[] => [...setUp, { id: START, place: start }, ...orders.filter((o) => o.what || o.place)]

/** The name of the round as a deck. All of it is in there. */
export function deckOf({ map, side, parts }: Draft): string {
  const writer = new Writer(map, side)
  for (const part of parts) {
    writer.seat(part.agent)
    for (const { at, place, what } of finished(part)) writer.line(at, place, what)
  }
  return MARK + writer.text
}

export const isSame = (a: Draft, b: Draft) => deckOf(a) === deckOf(b)

/** Which line of a part it is that the check complains about, by the number it has in an address. */
export const lineOf = (part: Part, number: number): number => finished(part)[number]?.id ?? START

const walks = (part: Part) => part.orders.filter((o) => !o.what)
const uses = (part: Part) => part.orders.filter((o) => o.what)
/** What one person can still be asked for. */
export const canPlace = (part: Part) => kitOf(part.agent).length > 0 && part.setUp.length < RULES.mostSetUps
export const canWalk = (part: Part) => walks(part).length < RULES.mostMoves
export const canUse = (part: Part) => kitOf(part.agent).length > 0 && uses(part).length < RULES.mostUses

/** The first of their abilities that is in none of their lines yet. */
function another({ agent, setUp, orders }: Part) {
  const kit = kitOf(agent)
  return kit.find((what) => ![...setUp, ...orders].some((l) => l.what === what)) ?? kit[0]
}

/** One more thing to put down, for now right where they wait. */
export const placing = (part: Part): Part => ({ ...part, setUp: [...part.setUp, line({ what: another(part), place: part.start })] })

/** Seconds between one order and the next, until somebody says otherwise. */
const PAUSE = 6

/** One more order. Most people walk somewhere, use something there, and walk on. */
export function going(part: Part): Part {
  const before = part.orders.at(-1)
  const walk = canWalk(part) && (!canUse(part) || !before || Boolean(before.what))
  const at = Math.min(RULES.ends, (before?.at ?? 0) + PAUSE)
  return { ...part, orders: [...part.orders, line({ at, what: walk ? undefined : another(part) })] }
}

/** Changes the line with this number, or the place where they wait. */
export function changed(part: Part, id: number, to: Omit<Partial<Line>, 'id'>): Part {
  if (id === START) return { ...part, start: to.place ?? part.start }
  const change = (lines: Line[]) => lines.map((l) => (l.id === id ? { ...l, ...to } : l))
  return { ...part, setUp: change(part.setUp), orders: inOrder(change(part.orders)) }
}

export const without = (part: Part, id: number): Part => ({ ...part, setUp: part.setUp.filter((l) => l.id !== id), orders: part.orders.filter((l) => l.id !== id) })

/** Another agent carries other things: each one becomes one of theirs. Whoever carries nothing only walks. */
function as(part: Part, agent: string): Part {
  const [had, has] = [kitOf(part.agent), kitOf(agent)]
  const swap = (l: Line) => (l.what ? { ...l, what: has[Math.max(0, had.indexOf(l.what)) % has.length] } : l)
  return has.length ? { ...part, agent, setUp: part.setUp.map(swap), orders: part.orders.map(swap) } : { ...part, agent, setUp: [], orders: walks(part) }
}

/** The other side comes in at the other end of the map. */
export const turned = (draft: Draft, side: Side): Draft => ({
  ...draft,
  side,
  parts: draft.parts.map((p) => (p.start === HOME[draft.side] ? { ...p, start: HOME[side] } : p)),
})

/** Every agent is there only once, so whoever had [agent] takes the one that is free now. */
export const recast = (draft: Draft, seat: number, agent: string): Draft => ({
  ...draft,
  parts: draft.parts.map((p, i) => (i === seat ? as(p, agent) : p.agent === agent ? as(p, draft.parts[seat]!.agent) : p)),
})
