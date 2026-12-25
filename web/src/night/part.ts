import type { Order, Seat } from '../data/types'
import { RULES, standInFor, type Phrase, type StandIn } from '../rehearsal'

/** What the voice wants at some moment. */
export interface Current {
  order: Order
  /** The second at which the voice begins with it, and the one at which it has to be done. */
  from: number
  until: number
}

/** How much of the time for an order is left, from 1 to 0. */
export const leftOf = (now: Current | undefined, second: number) => (now ? (now.until - second) / (now.until - now.from) : 0)

/** What one seat hears in one round, by the clock. */
export class Part {
  readonly standIn: StandIn
  readonly orders: Current[]
  /** What they hear before the round, and during it. */
  readonly setUp: Phrase[]
  readonly round: Phrase[]
  /** The same as [round], for whoever starts it by the clock of the game, some seconds early. */
  readonly early: Phrase[]

  constructor(readonly seat: Seat) {
    this.standIn = standInFor(seat)
    this.setUp = this.standIn.setUpPhrases()
    this.round = this.standIn.roundPhrases()
    this.early = this.standIn.roundPhrases(RULES.lead)
    const [begins, ends] = [this.standIn.begins(), this.standIn.ends()]
    this.orders = seat.orders.map((order, i) => ({ order, from: begins[i]!, until: ends[i]! }))
  }

  /** The order that the voice gave last. */
  current(second: number): Current | undefined {
    return this.orders.findLast((o) => o.from <= second)
  }

  /** What they have heard before the round starts, because there is no time for it afterwards. */
  get known(): Order[] {
    return this.orders.filter((o) => o.from === 0).map((o) => o.order)
  }

  /** Before the round: the second at which the voice has said everything, and a moment for it to sink in. */
  get told(): number {
    const last = this.setUp.at(-1)!
    return last.from + last.seconds + 1
  }

  /** Before the round: which of the things to put down the voice is at. After the last one they wait. */
  placing(second: number): number {
    // Everything takes two phrases: from where, and what.
    return Math.min(this.seat.setUp.length, Math.floor(Math.max(0, this.setUp.findLastIndex((p) => p.from <= second)) / 2))
  }

  /** Before the round: when the voice began with what it is at, for whoever has not caught it. */
  again(second: number): number {
    return this.setUp[2 * this.placing(second)]?.from ?? 0
  }

  /** Where somebody is who listens. */
  whereAt(second: number) {
    const [x, y] = this.standIn.whereAt(Math.min(Math.max(second, 0), RULES.ends))
    return { x: x!, y: y! }
  }
}
