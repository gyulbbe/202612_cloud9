import type { Side } from '../data/types'
import type { Language } from '../language/en'
import type { Layer } from './film'
import { hangsOn, type Habit } from './model'

/** Says how much there is on film of a team, or of one player. Nobody knows until the film is there. */
export function filmTitle({ headline }: Language, layer: Layer, n: number | undefined, who: string, side: Side, map: string): string {
  const on = headline.on(side, map)
  return n === undefined ? headline.did(who, on) : headline.film(layer, who, n, on)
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
  /** The kind of round the coach asks about. */
  money?: number
}

/** Says how much of the film will come back. Only what we expect in most rounds counts as "again". */
export function briefTitle({ headline }: Language, { own, sure, doubt, off = 0, team, ours, seen, side, map, money }: Sheet): string {
  const on = headline.on(side, map, money)
  if (!own.length && off) return headline.otherAgents(team, off, on)
  if (!own.length) return seen ? headline.nothing(team, on) : headline.noFilm(team, on)
  if (!sure.length) return headline.look(own.length, team, on)
  const remote = doubt.length > 0 && isRemote(sure)
  const title = (ours ? headline.givesAway : remote ? headline.expect : headline.again)(sure.length, team, on)
  return remote ? headline.if(title, hangsOn(doubt)) : title
}

/** What the headline hangs on: the agents that may not be picked. */
export function condition({ brief }: Language, sure: Habit[], doubt: Habit[]): string | undefined {
  const agents = hangsOn(doubt)
  if (!agents.length) return undefined
  return isRemote(sure) ? brief.unlikely(agents) : brief.if(agents)
}

interface Footage {
  rounds: number
  seconds: number
}

const minutes = ({ seconds }: Footage) => Math.max(1, Math.round(seconds / 60))

/** How much of the film to start with. There is no [all] when some of it shows a player with another team. */
export const watchFirst = ({ brief }: Language, some: Footage, all: Footage | undefined, ours: boolean) =>
  all ? brief.watchOf(some.rounds, all.rounds, minutes(some), minutes(all), ours) : brief.watch(some.rounds, minutes(some), ours)

/** They will rather pick something else. Then "will do again" would promise too much. */
const isRemote = (sure: Habit[]) => sure.every((h) => (h.spot.pick ?? 1) < 0.5)

/** Film of the players from when they were with other teams: who, and with which teams. */
export function borrowed(own: Habit[], names: Record<string, string>): [string, string[]][] | undefined {
  const teams = new Map<string, Set<string>>()
  for (const { who, spot } of own) for (const { team } of spot.tape) if (team) teams.set(who, (teams.get(who) ?? new Set()).add(names[team]!))
  return teams.size ? [...teams].map(([who, those]) => [who, [...those]]) : undefined
}
