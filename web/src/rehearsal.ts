import { Ground, rules, slug, StandIn, Writer, written, type Mark, type Phrase, type WrittenOrder } from 'dejavu-rehearsal'
import type { MapSheet, Seat } from './data/types'

export { Ground, slug, Writer, written, type Mark, type Phrase, type StandIn, type WrittenOrder }

/** How fast people walk, how near an ability has to be, and when everybody plays as they like. */
export const RULES = rules()

/** Centimeters, as everything on a map. */
export interface Spot {
  x: number
  y: number
}

/** Somebody who sits in this seat. The orders are those that the pipeline has checked: nothing is planned anew here. */
export function standInFor(seat: Seat): StandIn {
  const it = new StandIn(seat.agent, seat.start.label, seat.start.x, seat.start.y)
  for (const o of seat.setUp) it.setUp(o.what!, o.place, o.x, o.y)
  for (const way of seat.before ?? []) it.before(way)
  for (const o of seat.orders) {
    if (o.what) it.use(o.at!, o.what, o.place, o.x, o.y)
    else it.walk(o.at!, o.place, o.towards, o.way!)
  }
  return it
}

const grounds = new WeakMap<MapSheet, Ground>()

/** Where people can walk on this map. Drawing it up takes a moment, so it is kept. */
export function groundOf(sheet: MapSheet): Ground {
  let ground = grounds.get(sheet)
  if (!ground) grounds.set(sheet, (ground = new Ground(sheet.floor[0]!)))
  return ground
}

/** What somebody used: which ability, in which second of the round, and where they stood. Negative seconds are before it. */
export interface Use extends Spot {
  what: string
  at: number
}

/** One mark for every order to use something: first those for the setup, then the others. */
export const marksFor = (who: StandIn, uses: Use[]): Mark[] =>
  who.score(
    uses.map((u) => u.what),
    uses.map((u) => u.at),
    uses.map((u) => Math.round(u.x)),
    uses.map((u) => Math.round(u.y)),
  )
