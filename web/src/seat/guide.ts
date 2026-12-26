import type { Order, Place } from '../data/types'
import { around, fit, type Frame } from '../night/camera'
import { breath, mark, type Names } from '../night/marks'
import type { Look, Scene } from '../night/Night'
import type { Brush } from '../night/paint'
import type { Part } from '../night/part'
import { metersTo } from '../night/walker'
import { RULES, type Spot } from '../rehearsal'

/** Centimeters of map around what matters. */
const MARGIN = 1300
/** Pixels per centimeter. On a large screen it shows more of the map instead of a larger one. */
const LARGEST = 0.17

/** The small map on a phone: where somebody is who listens, and where they have to go. */
export class Guide implements Scene {
  constructor(
    private readonly part: Part,
    private readonly names: Names,
    /** What the voice is telling them: what to put down before the round, or what to do in it. */
    private readonly phase: 'before' | 'round',
    /** The second of that. */
    private readonly clock: () => number,
  ) {}

  private get goal(): Order | Place {
    const { seat } = this.part
    return (this.phase === 'before' ? seat.setUp[this.part.placing(this.clock())] : this.part.current(this.clock())?.order) ?? seat.start
  }

  /** How they get there. */
  private get way(): Spot[] {
    const { part } = this
    return corners((this.phase === 'before' ? part.seat.before?.[part.placing(this.clock())] : part.current(this.clock())?.order.way) ?? [])
  }

  /** Nobody can say where they are before the round. They walk by themselves then. */
  private get me(): Spot | undefined {
    return this.phase === 'round' ? this.part.whereAt(this.clock()) : undefined
  }

  direct(_: number, frame: Frame): Look {
    const points = [this.goal, ...(this.me ? [this.me] : [...this.part.seat.setUp, ...this.way])]
    const shot = fit(around(points, MARGIN), frame)
    return { ...shot, scale: Math.min(LARGEST, shot.scale), quickness: 3 }
  }

  paint(brush: Brush) {
    const { part, names, goal, way, me } = this
    const order = 'place' in goal ? goal : undefined
    brush.clear()
    brush.plan()
    brush.names(names.place, { sites: 0.4, places: 0.7 })
    for (const o of part.seat.setUp) if (o !== goal) mark(brush, { ...o, what: o.what! }, { color: 'you', alpha: 0.45 })
    if (way.length) brush.way(way, { color: 'you', width: 2.5, alpha: 0.8 })
    brush.ring(goal, order?.what ? RULES.meters : 1.5, { color: 'you', width: 2.5 }, 0.12)
    if (order?.what) mark(brush, { ...order, what: order.what }, { color: 'you', label: me && metersTo(goal, me) > 3 ? names.ability(order.what) : undefined })
    if (me) brush.dot(me, { color: 'you', size: 9, pulse: breath(brush.time) })
    else if (!order?.what) brush.dot(goal, { color: 'you', size: 9, pulse: breath(brush.time) })
  }
}

/** A way as it is in the files: x and y of every corner, one after the other. */
const corners = (way: number[]): Spot[] => Array.from({ length: way.length / 2 }, (_, i) => ({ x: way[2 * i]!, y: way[2 * i + 1]! }))
