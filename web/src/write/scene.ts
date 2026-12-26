import type { MapSheet } from '../data/types'
import type { Names } from '../night/marks'
import type { Brush } from '../night/paint'
import { corners } from '../night/tracks'
import type { Spot } from '../rehearsal'
import { Rehearsing } from '../rehearse/scene'
import type { WrittenRound } from '../rehearse/written'

/** Meters around the place of the line that somebody is working on. */
const RING = 2.5
/** On a map narrower than this, in pixels, the names of the places would cover each other. */
const NARROW = 520

/** A round that somebody is writing. It plays over and over, and whoever points at a place moves a line there. */
export class Writing extends Rehearsing {
  /** Where the line is done that they are working on. */
  spot?: Spot
  onTap: (to: Spot) => void = () => {}
  private readonly ways: { agent: string; way: Spot[] }[]

  constructor(
    sheet: MapSheet,
    deck: WrittenRound,
    private readonly says: Names,
    still: boolean,
  ) {
    const round = deck.rounds[0]!
    super(sheet, deck, round, says, still)
    this.ways = round.seats.flatMap(({ agent, orders }) => orders.flatMap((o) => (o.way ? [{ agent, way: corners(o.way) }] : [])))
  }

  tap(to: Spot) {
    this.onTap(to)
  }

  override paint(brush: Brush) {
    super.paint(brush)
    if (brush.frame.width > NARROW) brush.names(this.says.place, { sites: 0, places: 0.6 })
    for (const { agent, way } of this.ways) if (agent === this.picked) brush.way(way, { color: 'you', alpha: 0.55, dash: [2, 7] })
    if (this.spot) brush.ring(this.spot, RING, { color: 'you', width: 2.5 }, 0.2)
  }
}
