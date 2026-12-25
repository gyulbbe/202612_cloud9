import type { Brief, Choice, Fixture, Kind, MapBrief, Side, Spot, Tell } from '../data/types'
import { abilityLingo, agentName, placeLine } from '../data/words'
import { asked } from '../engine'

/** A spot that made it onto the brief. */
export interface Habit {
  key: string
  kind: Kind
  spot: Spot
  who: string
  /** "Viper wall", "plants on C" */
  what: string
  /** Position in the list of their own habits; 0 for everything else. */
  number: number
}

/** The spots of one side, most likely first, as the pipeline sorted them. */
export function habitsOf(brief: Brief, map: MapBrief, side: Side): Habit[] {
  const names = new Map(brief.players.map((p) => [p.id, p.name]))
  let number = 0
  return map[side].spots.map((spot) => ({
    key: `${spot.family}/${spot.player}/${spot.what}/${spot.x}/${spot.y}`,
    kind: spot.kind,
    spot,
    who: names.get(spot.player) ?? 'Unknown',
    what: spot.family === 'plant-spot' ? `plants on ${spot.what}` : `${agentName(spot.agent)} ${abilityLingo(spot.what)}`,
    number: spot.kind === 'own' ? ++number : 0,
  }))
}

/** The rest of the sentence: "from B Site", or "near C Window" where the site has been named already. */
export function whereOf({ spot }: Habit): string {
  if (spot.family !== 'plant-spot') return placeLine(spot.what, spot.place)
  const site = `${spot.what} Site`
  return spot.place.startsWith(site) ? spot.place.slice(site.length).trim() : `near ${spot.place}`
}

/** We expect it in more rounds than not. The others set a player apart too, but are only worth a look. */
export const isSure = (h: Habit) => h.spot.p >= 0.5

/** Something that depends on a player bringing an agent. [actual] is there once they did, in a match that has been played. */
export interface OnAgent {
  player: string
  agent?: string
  actual?: string
}

/** Whether they brought the agent. Undefined while nobody can know. */
export type Brought = (what: OnAgent) => boolean | undefined

export const SIDES: Side[] = ['defense', 'attack']

/** How many numbered habits there are on one side of a map. */
export const numbered = (map: MapBrief, side: Side) => map[side].spots.filter((s) => s.kind === 'own').length

/** The sheets worth handing out: every map and side with a numbered habit, in the order of the tabs, the side with more to say first. */
export function sheetsOf(brief: Brief): { map: MapBrief; side: Side }[] {
  return brief.maps.flatMap((map) =>
    SIDES.toSorted((a, b) => numbered(map, b) - numbered(map, a))
      .filter((side) => numbered(map, side) > 0)
      .map((side) => ({ map, side })),
  )
}

/** What to open: the map and side in the address, or else where there is most to say about them. */
export function stageOf(brief: Brief, map?: string, side?: Side): { map: MapBrief; side: Side } {
  const named = brief.maps.filter((m) => m.map === map)
  const stages = (named.length ? named : brief.maps).flatMap((m) => (side ? [side] : SIDES).map((s) => ({ map: m, side: s })))
  return stages.toSorted((a, b) => numbered(b.map, b.side) - numbered(a.map, a.side))[0]!
}

/** The site this gives away, when it moves the odds by enough to act on. */
export function leadsTo(tell?: Tell) {
  if (!tell) return undefined
  const lift = tell.sites.map((s, i) => s - tell.base[i]!)
  const top = lift.indexOf(Math.max(...lift))
  return lift[top]! >= 0.1 ? { site: 'ABC'[top]!, chance: tell.sites[top]!, usual: tell.base[top]! } : undefined
}

/** Whether the scouted team lost a round, by how the attack ended. */
export const lostIn = (family: Spot['family'], attack: string) => (attack === attack.toUpperCase()) === (family === 'defense-setup')

/** The rounds in which a habit was on the map, and how many of them they lost anyway. */
export interface Fate {
  rounds: number
  lost: number
  /** By where the attack went, in the order of the map. The last one has no site: there the attack never got onto one. */
  parts: { site?: string; rounds: number; lost: number }[]
}

/** How the rounds on tape ended. Where to look, not what to do: see "Two hunches" in docs/METHODOLOGY.md. */
export function fateOf({ family, tape }: Spot, sites: string[]): Fate {
  const ends = tape.flatMap((t) => [...(t.attack ?? '')].filter((_, i) => t.rounds[i] === '1'))
  const lost = (some: string[]) => some.filter((end) => lostIn(family, end)).length
  const parts = [...sites, undefined].map((site) => ({ site, ends: ends.filter((end) => end.toUpperCase() === (site ?? 'X')) }))
  return { rounds: ends.length, lost: lost(ends), parts: parts.filter((p) => p.ends.length).map((p) => ({ site: p.site, rounds: p.ends.length, lost: lost(p.ends) })) }
}

/** A player and an agent that part of the brief depends on. */
export interface Doubt {
  player: string
  who: string
  agent: string
  pick: number
}

/** The agents that habits hang on, each player once. Only where there is doubt about them. */
export function hangsOn(habits: Habit[]): Doubt[] {
  const by = new Map(habits.flatMap(({ who, spot: { player, agent, pick } }) => (agent && (pick ?? 1) < SAFE_PICK ? [[player + agent, { player, who, agent, pick: pick! }]] : [])))
  return [...by.values()]
}

/** From here on we take the agent for granted. */
export const SAFE_PICK = 0.9

export interface LineupRow {
  id: string
  name: string
  /** Their likeliest agent. Undefined when we have no film of them on this map. */
  agent?: string
  /** Below one in three, naming an agent would be a guess. */
  known: boolean
  agentChance: number
  /** Chance of standing closest to each site, five seconds in. */
  guards?: Choice
  operator?: Choice
  pistol?: Choice
}

export function lineupOf(brief: Brief, map: MapBrief, side: Side): LineupRow[] {
  return brief.players.map(({ id, name }) => {
    const pick = map.lineup.find((c) => c.player === id)?.options[0]
    const mine = (c: Choice) => c.player === id && c.agent === pick?.label && (c.side ?? side) === side
    return {
      id,
      name,
      agent: pick?.label,
      known: (pick?.p ?? 0) >= 1 / 3,
      agentChance: pick?.p ?? 0,
      guards: map[side].choices.find((c) => c.family === 'guards-5' && mine(c)),
      operator: brief.operators.find(mine),
      pistol: brief.pistols.find(mine),
    }
  })
}

/** Rounds of today's match in which the scouted team played this side. */
export function roundsOf(fixture: Fixture | undefined, brief: Brief, map: string, side: Side) {
  if (!fixture) return []
  const me = fixture.match.teams.indexOf(brief.team)
  const game = fixture.games.find((g) => g.map === map)
  return (game?.rounds ?? []).filter((r) => (r.attackers === me) === (side === 'attack')).map((r) => ({ ...r, won: r.winner === me, money: r.money[me]! }))
}

export type SideRound = ReturnType<typeof roundsOf>[number]

/** What the numbered habits promised for the first [played] rounds, and what happened. The proof page counts the same way. */
export function grade(habits: Habit[], played: number): { expected: number; seen: number; count: number } {
  let expected = 0
  let seen = 0
  let count = 0
  for (const { spot, kind } of habits) {
    // A habit on an agent they did not pick never got its chance.
    if (!spot.actual || kind !== 'own') continue
    const rounds = asked(spot.actual.slice(0, played))
    expected += spot.p * rounds.length
    for (const c of rounds) if (c === '1') seen++
    count++
  }
  return { expected, seen, count }
}
