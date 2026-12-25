import type { Side } from '../data/types'
import { agentName, count, percent } from '../data/words'
import type { Layer } from './film'
import { hangsOn, type Habit } from './model'

const all = new Intl.ListFormat('en')
const things = (n: number) => count(n, 'thing')
const doing = (side: Side, map: string) => `${side === 'defense' ? 'defending' : 'attacking'} on ${map}`

export const unseen = (team: string, map: string) => `The data has no earlier match of ${team} on ${map}.`

/** Says how much there is on film of a team, or of one player. Nobody knows until the film is there. */
export function filmTitle(layer: Layer, n: number | undefined, who: string, side: Side, map: string): string {
  if (n === undefined) return `What ${who} did ${doing(side, map)}`
  const what = { operator: `Where ${who} held the Operator`, kills: `Where ${who} got ${count(n, 'kill')}`, utility: `${things(n)} ${who} did` }[layer]
  return `${what} ${doing(side, map)}`
}

interface Sheet {
  /** What sets the team apart, on agents that they brought or still might. */
  own: Habit[]
  /** Those we expect in more rounds than not, by the number on the screen. */
  sure: Habit[]
  /** Those of them that hang on an agent nobody has seen them pick yet. */
  doubt: Habit[]
  /** Habits on agents that stayed home. */
  off?: number
  team: string
  /** This is our own team, so the others are reading it. */
  ours: boolean
  /** Whether there is film of the team on this map. */
  seen: boolean
  side: Side
  map: string
  /** The kind of round the coach asks about: "in pistol rounds". */
  kind?: string
}

/** Says how much of the film will come back. Only what we expect in most rounds counts as "again". */
export function briefTitle({ own, sure, doubt, off = 0, team, ours, seen, side, map, kind }: Sheet): string {
  const where = doing(side, map) + (kind ? ` ${kind}` : '')
  if (!own.length && off) return `${team} brought other agents: ${off === 1 ? 'the habit does' : 'the habits do'} not apply ${where}`
  if (!own.length) return `${seen ? `Nothing sets ${team} apart` : `No film of ${team}`} ${where}`
  if (!sure.length) return `${things(own.length)} worth a look: ${team} ${where}`
  if (!doubt.length || !isRemote(sure)) return `${things(sure.length)} ${team} ${ours ? 'gives away' : 'will do again'} ${where}`
  return `${ours ? `${things(sure.length)} ${team} gives away` : `${things(sure.length)} to expect from ${team}`} ${where}, if ${all.format(hangsOn(doubt).map((a) => `${a.who} picks ${agentName(a.agent)}`))}`
}

/** What the headline hangs on: the agents that may not be picked. */
export function condition(sure: Habit[], doubt: Habit[]): string | undefined {
  const agents = hangsOn(doubt)
  if (!agents.length) return undefined
  if (isRemote(sure)) return `${all.format(agents.map((a) => `${a.who} picks ${agentName(a.agent)} ${percent(a.pick)} of the time`))}.`
  return `If ${all.format(agents.map((a, i) => `${a.who} ${i ? '' : 'picks '}${agentName(a.agent)} (${percent(a.pick)})`))}.`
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
