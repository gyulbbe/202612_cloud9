import type { Ground, Spot } from '../rehearsal'
import type { Brush, Color } from './paint'
import type { Extra } from './tracks'

/** How far somebody sees at night on this map, in meters. */
export const SIGHT = 45
const RAYS = 720
/** What somebody saw stays on the map for so many seconds, as in the game. */
const REMEMBERED = 1.5

const whole = ({ x, y }: Spot): [number, number] => [Math.round(x), Math.round(y)]

/** Everything that can be seen from a place. */
export const viewFrom = (ground: Ground, at: Spot) => ground.view(...whole(at), SIGHT, RAYS)

export const canSee = (ground: Ground, a: Spot, b: Spot, meters = SIGHT) => Math.hypot(a.x - b.x, a.y - b.y) <= meters * 100 && ground.sees(...whole(a), ...whole(b))

/** The other side. Nobody knows where they are until somebody sees them. */
export class Others {
  private readonly seen = new Map<Extra, { at: Spot; since: number }>()

  constructor(
    private readonly ground: Ground,
    readonly all: Extra[],
  ) {}

  /** What these eyes see at this second of the round. */
  look(second: number, eyes: Spot[], meters = SIGHT) {
    for (const one of this.all) {
      const at = one.whereAt(second)
      if (eyes.some((e) => canSee(this.ground, e, at, meters))) this.seen.set(one, { at, since: second })
    }
  }

  forget() {
    this.seen.clear()
  }

  /** Those in sight, and for a moment those who just were. */
  paint(brush: Brush, second: number, name: (one: Extra) => string, color: Color = 'foe') {
    for (const [one, { at, since }] of this.seen) {
      const gone = (second - since) / REMEMBERED
      if (gone >= 0 && gone < 1) brush.dot(at, { color, alpha: 1 - gone, label: name(one), hollow: gone > 0 })
    }
  }
}
