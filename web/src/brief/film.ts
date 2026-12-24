import type { Cells, Reel, Side } from '../data/types'
import type { Habit } from './model'

export type Layer = 'utility' | 'operator' | 'kills'

export interface FilmFilter {
  layer: Layer
  player: string
  what: string
  /** Only matches in which this agent was in the line-up. */
  comp: string
  patch: string
  bands: [boolean, boolean, boolean]
}

export const EVERYTHING: FilmFilter = { layer: 'utility', player: '', what: '', comp: '', patch: '', bands: [true, true, true] }

export interface Dot {
  /** Centimeters on the map. */
  x: number
  y: number
  n: number
  player: string
  what: string
  /** Index of the habit this dot belongs to, or -1 for a one-off. */
  habit: number
}

const cellsOf = (reel: Reel, layer: Layer): Cells => (layer === 'utility' ? reel.casts : layer === 'kills' ? reel.kills : reel.operator)

/** Matches that had been played before [before], so a brief never shows film from its own future. */
function known(reel: Reel, before: string | undefined): boolean[] {
  return reel.matches.map((m) => !before || m.date < before)
}

/** The dots scouting tools draw: what this team did, on one side of one map. */
export function dotsOf(reel: Reel, side: Side, filter: FilmFilter, habits: Habit[], before?: string): Dot[] {
  const c = cellsOf(reel, filter.layer)
  const s = side === 'attack' ? 0 : 1
  const allowed = known(reel, before).map(
    (ok, m) => ok && (!filter.patch || reel.patches[m] === filter.patch) && (!filter.comp || reel.agents[m]!.includes(filter.comp)),
  )
  const dots: Dot[] = []
  for (let i = 0; i < c.n.length; i++) {
    if (c.side[i] !== s || !allowed[c.match[i]!] || !filter.bands[c.band[i]!]) continue
    const player = reel.players[c.player[i]!]!.id
    const what = reel.names[c.what[i]!]!
    if ((filter.player && filter.player !== player) || (filter.what && filter.what !== what)) continue
    // Counts are per square meter. A fixed offset inside the meter keeps them from lining up like graph paper.
    const x = (c.x[i]! + scatter(i)) * 100
    const y = (c.y[i]! + scatter(i + 7919)) * 100
    const habit = c.band[i] === 0 && filter.layer === 'utility' ? habits.findIndex((h) => belongs(h, player, what, x, y)) : -1
    dots.push({ x, y, n: c.n[i]!, player, what, habit })
  }
  return dots
}

/** What else the player and the ability could be set to without ending up with nothing. */
export function choicesOf(reel: Reel, side: Side, filter: FilmFilter, before?: string): { players: Set<string>; whats: Set<string> } {
  const without = (part: Partial<FilmFilter>) => dotsOf(reel, side, { ...filter, ...part }, [], before)
  return { players: new Set(without({ player: '' }).map((d) => d.player)), whats: new Set(tallies(without({ what: '' })).map((t) => t.what)) }
}

/** The pipeline counts a use to a spot within 4.8 m of its center. */
const REACH = 480
const belongs = (h: Habit, player: string, what: string, x: number, y: number) =>
  h.kind !== 'trap' && h.spot.player === player && h.spot.what === what && Math.hypot(h.spot.x - x, h.spot.y - y) < REACH

function scatter(i: number): number {
  const v = Math.sin(i * 12.9898) * 43758.5453
  return v - Math.floor(v)
}

export interface Tally {
  player: string
  what: string
  n: number
}

/** Who used what how often. */
export function tallies(dots: Dot[]): Tally[] {
  const by = new Map<string, Tally>()
  for (const d of dots) {
    const key = `${d.player}/${d.what}`
    const t = by.get(key)
    if (t) t.n += d.n
    else by.set(key, { player: d.player, what: d.what, n: d.n })
  }
  return [...by.values()].sort((a, b) => b.n - a.n)
}

/** Matches and rounds behind the picture, and for how long they were played. */
export function sampleOf(reel: Reel, side: Side, filter: FilmFilter, before?: string): { matches: number; rounds: number; seconds: number } {
  const s = side === 'attack' ? 0 : 1
  let matches = 0
  let rounds = 0
  let seconds = 0
  known(reel, before).forEach((ok, m) => {
    if (!ok || (filter.patch && reel.patches[m] !== filter.patch) || (filter.comp && !reel.agents[m]!.includes(filter.comp))) return
    matches++
    rounds += reel.rounds[m]![s]!
    seconds += reel.seconds[m]![s]!
  })
  return { matches, rounds, seconds }
}
