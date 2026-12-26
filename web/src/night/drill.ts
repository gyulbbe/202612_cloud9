import type { Order, Seat } from '../data/types'
import { marksFor, RULES, type Ground, type Mark, type Spot, type Use } from '../rehearsal'
import { Part, type Current } from './part'
import { metersTo, Walker } from './walker'

/** How long the last order gets before the round is over, a little longer than it may be late. */
const AFTER = 3.5
/** After so many seconds without a key or a finger, the app walks for whoever sits there. */
export const PATIENCE = 6
/** Meters. A step to the side that nobody notices. */
const BESIDE = 0.75
/** So often a second we write down where they are. */
const STEPS = 10

/** One seat of a round, played on this screen: first the setup without any hurry, then the round by the clock. */
export class Drill {
  readonly part: Part
  readonly me: Walker
  readonly uses: Use[] = []
  /** Where they were during the round. */
  readonly trail: Spot[] = []
  /** The app walks, because nobody has touched anything. */
  alone = false
  /** Somebody has done at least a part of it. */
  mine = false
  private untouched = 0
  /** Where the app walks when it has to catch up. */
  private goal?: Spot
  /** How many of the orders to use something are over, whether somebody did them or not. */
  private spent = 0

  constructor(
    readonly seat: Seat,
    ground: Ground,
    /** Where they stand when the setup begins. */
    from: Spot = seat.setUp[0] ?? seat.start,
  ) {
    this.part = new Part(seat)
    this.me = new Walker(ground, from)
  }

  /** What to put down next before the round. Nothing when everything is in place. */
  get next(): Order | undefined {
    return this.seat.setUp[this.uses.length]
  }

  /** The round ends with the last order. What comes after it is up to them. */
  get ends(): number {
    return Math.min(RULES.ends, Math.max(...this.part.orders.map((o) => o.until)) + AFTER)
  }

  /** Somebody pressed a key or touched the map. */
  touched() {
    this.mine = true
    this.untouched = 0
    if (!this.alone) return
    this.alone = false
    this.me.stop()
  }

  /** Before the round: walks on, and puts things down when nobody else does. */
  prepare(seconds: number) {
    this.wait(seconds)
    if (this.alone && this.next && !this.me.walks) {
      if (metersTo(this.me.at, this.next) > 0.5) this.me.go(this.next)
      else if (this.untouched > 1) this.act()
    }
    this.me.step(seconds)
  }

  /** The round begins. */
  begin() {
    this.me.stop()
    this.me.at = this.seat.start
    this.trail.length = 0
    this.uses.length = this.seat.setUp.length
    this.spent = 0
  }

  /** During the round. */
  play(second: number, seconds: number) {
    this.wait(seconds)
    if (this.alone) this.follow(second)
    this.me.step(seconds)
    while (this.trail.length <= second * STEPS) this.trail.push({ ...this.me.at })
    // The next order to use something begins, so the last one is over.
    const uses = this.part.orders.filter((o) => o.order.what)
    while (uses[this.spent + 1] && uses[this.spent + 1]!.from <= second) this.spent++
    const due = this.alone && this.ready(second) ? uses[this.spent] : undefined
    if (due && second >= due.until && (metersTo(this.me.at, due.order) <= RULES.meters || second >= due.until + RULES.seconds)) this.act(second)
  }

  /** Does what the voice says. Whoever has been left somewhere else walks to where the order leads. */
  private follow(second: number) {
    const there = this.part.whereAt(second)
    if (metersTo(this.me.at, there) < BESIDE) {
      this.me.stop()
      this.me.at = there
      return
    }
    const goal = this.current(second)?.order ?? this.seat.start
    if (goal !== this.goal || !this.me.walks) this.me.go(goal)
    this.goal = goal
  }

  /** The order that the voice gave last. */
  current(second: number): Current | undefined {
    return this.part.current(second)
  }

  /** The order that the button is for, once the voice has begun with it. */
  ready(second: number): Order | undefined {
    const next = this.part.orders.filter((o) => o.order.what)[this.spent]
    return next && next.from <= second ? next.order : undefined
  }

  /** Uses what is asked for. Says whether that was possible. */
  act(second?: number): boolean {
    if (second === undefined) {
      const order = this.next
      if (!order || metersTo(this.me.at, order) > RULES.meters) return false
      this.uses.push({ what: order.what!, at: -1, ...this.me.at })
      this.untouched = 0
      return true
    }
    const order = this.ready(second)
    if (!order) return false
    this.uses.push({ what: order.what!, at: second, ...this.me.at })
    this.spent++
    return true
  }

  /** One mark for everything they were told to use, first the setup. */
  get marks(): Mark[] {
    return marksFor(this.part.standIn, this.uses)
  }

  private wait(seconds: number) {
    this.untouched += seconds
    if (this.alone || this.untouched <= PATIENCE) return
    this.alone = true
    this.me.stop()
  }
}
