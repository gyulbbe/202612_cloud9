import type { Brief, Choice, Fixture, MapBrief, Side, Spot, Tell } from '../data/types'
import { abilityLingo, agentName } from '../data/words'
import { asked } from '../engine'

export type Kind = 'theirs' | 'standard' | 'trap' | 'plant'

/** A spot that made it onto the brief. */
export interface Habit {
  key: string
  kind: Kind
  spot: Spot
  who: string
  /** "Viper wall", "plant" */
  what: string
  /** Position in the list of their own habits; 0 for everything else. */
  number: number
}

/** Habits that set this team apart come first; what everybody does on this map is worth one line, not a slot. */
function kindOf(s: Spot): Kind {
  // Film says a lot, the forecast says little. If the two agree it is no trap, just something everybody does.
  if (s.verdict === 'TRAP') return s.p <= 0.75 * s.film ? 'trap' : 'standard'
  if (s.family === 'plant-spot') return 'plant'
  return s.p >= 1.5 * s.league || s.p - s.league >= 0.15 ? 'theirs' : 'standard'
}

export function habitsOf(brief: Brief, map: MapBrief, side: Side): Habit[] {
  const names = new Map(brief.players.map((p) => [p.id, p.name]))
  const lineup = likelyAgents(map)
  let number = 0
  return map[side].spots
    // A player's habits on an agent they will hardly pick would only take up space.
    .filter((s) => !s.agent || s.actual !== undefined || (lineup.get(s.player)?.get(s.agent) ?? 0) >= 0.2)
    .toSorted((a, b) => b.p - a.p)
    .map((spot) => {
      const kind = kindOf(spot)
      return {
        key: `${spot.family}/${spot.player}/${spot.what}/${spot.x}/${spot.y}`,
        kind,
        spot,
        who: names.get(spot.player) ?? 'Unknown',
        what: spot.family === 'plant-spot' ? `plants on ${spot.what}` : `${agentName(spot.agent)} ${abilityLingo(spot.what)}`,
        number: kind === 'theirs' ? ++number : 0,
      }
    })
}

/** The site this gives away, when it moves the odds by enough to act on. */
export function leadsTo(tell?: Tell) {
  if (!tell) return undefined
  const lift = tell.sites.map((s, i) => s - tell.base[i]!)
  const top = lift.indexOf(Math.max(...lift))
  return lift[top]! >= 0.1 ? { site: 'ABC'[top]!, chance: tell.sites[top]!, usual: tell.base[top]! } : undefined
}

/** Chance of every agent per player on this map. */
export function likelyAgents(map: MapBrief): Map<string, Map<string, number>> {
  return new Map(map.lineup.map((c) => [c.player, new Map(c.options.map((o) => [o.label, o.p]))]))
}

export interface LineupRow {
  id: string
  name: string
  agent?: string
  agentChance: number
  /** Chance of standing closest to each site at 0:05. */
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
  return (game?.rounds ?? []).filter((r) => (r.attackers === me) === (side === 'attack')).map((r) => ({ ...r, won: r.winner === me }))
}

export type SideRound = ReturnType<typeof roundsOf>[number]

/** What we promised for the first [played] rounds, and what happened. Counts the same habits as the proof page: a warning is no promise. */
export function grade(habits: Habit[], played: number): { expected: number; seen: number; count: number } {
  let expected = 0
  let seen = 0
  let count = 0
  for (const { spot } of habits) {
    if (!spot.actual || spot.verdict === 'TRAP') continue
    const rounds = asked(spot.actual.slice(0, played))
    expected += spot.p * rounds.length
    for (const c of rounds) if (c === '1') seen++
    count++
  }
  return { expected, seen, count }
}

/** The same for every map and both sides of a match. */
export function gradeMatch(brief: Brief): { expected: number; seen: number } {
  const total = { expected: 0, seen: 0 }
  for (const map of brief.maps) {
    for (const side of ['defence', 'attack'] as const) {
      const g = grade(habitsOf(brief, map, side), Infinity)
      total.expected += g.expected
      total.seen += g.seen
    }
  }
  return total
}
