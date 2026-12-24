import type { Side } from '../data/types'
import { count, percent } from '../data/words'
import type { Layer } from './film'
import { hangsOn, isSure, type Habit } from './model'

const all = new Intl.ListFormat('en')
const things = (n: number) => count(n, 'thing')
const doing = (side: Side, map: string) => `${side === 'defense' ? 'defending' : 'attacking'} on ${map}`

export const unseen = (team: string, map: string) => `The data has no earlier match of ${team} on ${map}.`

/** Says how much there is on film of a team, or of one player. */
export function filmTitle(layer: Layer, n: number, who: string, side: Side, map: string): string {
  const what = { operator: `Where ${who} held the Operator`, kills: `Where ${who} got ${count(n, 'kill')}`, utility: `${things(n)} ${who} did` }[layer]
  return `${what} ${doing(side, map)}`
}

interface Sheet {
  /** What sets the team apart. */
  own: Habit[]
  team: string
  /** This is our own team, so the others are reading it. */
  ours: boolean
  /** Whether there is film of the team on this map. */
  seen: boolean
  side: Side
  map: string
}

/** Says how much of the film will come back. Only what we expect in most rounds counts as "again". */
export function briefTitle({ own, team, ours, seen, side, map }: Sheet): string {
  const sure = own.filter(isSure)
  const where = doing(side, map)
  if (!own.length) return `${seen ? `Nothing sets ${team} apart` : `No film of ${team}`} ${where}`
  if (!sure.length) return `${things(own.length)} worth a look: ${team} ${where}`
  if (!isRemote(sure)) return `${things(sure.length)} ${team} ${ours ? 'gives away' : 'will do again'} ${where}`
  return `${ours ? `${things(sure.length)} ${team} gives away` : `${things(sure.length)} to expect from ${team}`} ${where}, if ${all.format(hangsOn(sure).map((a) => `${a.who} picks ${a.agent}`))}`
}

/** What the headline hangs on: the agents that may not be picked. */
export function condition(own: Habit[]): string | undefined {
  const sure = own.filter(isSure)
  const agents = hangsOn(sure)
  if (!agents.length) return undefined
  if (isRemote(sure)) return `${all.format(agents.map((a) => `${a.who} picks ${a.agent} ${percent(a.pick)} of the time`))}.`
  return `If ${all.format(agents.map((a, i) => `${a.who} ${i ? '' : 'picks '}${a.agent} (${percent(a.pick)})`))}.`
}

interface Footage {
  rounds: number
  seconds: number
}

const minutes = ({ seconds }: Footage) => Math.max(1, Math.round(seconds / 60))

/** How much of the film to start with. There is no [all] when some of it shows a player with another team. */
export function watchFirst(some: Footage, all: Footage | undefined, ours: boolean): string {
  const start = ours ? 'They will watch' : 'Watch'
  if (!all) return `${start} ${count(some.rounds, 'round')} first: ${count(minutes(some), 'minute')}.`
  return `${start} ${some.rounds} of ${ours ? 'our' : 'their'} ${count(all.rounds, 'round')} first: ${minutes(some)} of ${count(minutes(all), 'minute')}.`
}

/** They will rather pick something else. Then "will do again" would promise too much. */
const isRemote = (sure: Habit[]) => sure.every((h) => (h.spot.pick ?? 1) < 0.5)

/** Film of the players from when they were with other teams: "adverso with KRÜ Esports". */
export function borrowed(own: Habit[], names: Record<string, string>): string | undefined {
  const teams = new Map<string, Set<string>>()
  for (const { who, spot } of own) for (const { team } of spot.tape) if (team) teams.set(who, (teams.get(who) ?? new Set()).add(names[team]!))
  return teams.size ? all.format([...teams].map(([who, those]) => `${who} with ${all.format(those)}`)) : undefined
}
