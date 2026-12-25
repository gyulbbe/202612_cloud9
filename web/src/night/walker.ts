import { RULES, type Ground, type Spot } from '../rehearsal'

const CM = 100
/** Whoever runs along a wall slides along it: the closest direction that is free, as far as nearly sideways. */
const TURNS = [0, 15, -15, 30, -30, 45, -45, 60, -60, 75, -75].map((degrees) => (degrees * Math.PI) / 180)

/** Meters. Whoever runs against a wall this close to an opening means the opening. */
const BESIDE = 2.5

/** Somebody who is steered on this screen, as fast as people run in the game. */
export class Walker {
  /** Where they still have to go, corner by corner. */
  private way: Spot[] = []
  private heading: [number, number] = [0, 0]

  constructor(
    private readonly ground: Ground,
    public at: Spot,
  ) {}

  get walks() {
    return this.way.length > 0 || this.heading[0] !== 0 || this.heading[1] !== 0
  }

  /** Around the walls to that place. Somewhere that nobody can reach is ignored. */
  go(to: Spot) {
    const way = this.ground.way(...whole(this.at), ...whole(to))
    if (!way) return
    this.way = []
    for (let i = 2; i < way.length; i += 2) this.way.push({ x: way[i]!, y: way[i + 1]! })
  }

  /** In this direction for as long as nobody says otherwise. 0, 0 stops. */
  steer(dx: number, dy: number) {
    const length = Math.hypot(dx, dy)
    this.heading = length ? [dx / length, dy / length] : [0, 0]
    if (length) this.way = []
  }

  stop() {
    this.way = []
    this.heading = [0, 0]
  }

  step(seconds: number) {
    let left = seconds * RULES.metersPerSecond * CM
    const [dx, dy] = this.heading
    if (dx || dy) {
      this.slide(dx, dy, left)
      return
    }
    while (left > 0 && this.way.length) {
      const next = this.way[0]!
      const far = metersTo(this.at, next) * CM
      if (far <= left) {
        this.at = next
        this.way.shift()
        left -= far
      } else {
        this.at = { x: this.at.x + ((next.x - this.at.x) / far) * left, y: this.at.y + ((next.y - this.at.y) / far) * left }
        left = 0
      }
    }
  }

  private slide(dx: number, dy: number, length: number) {
    for (const turn of TURNS) {
      const [cos, sin] = [Math.cos(turn), Math.sin(turn)]
      const step = length * cos
      const to = { x: this.at.x + (dx * cos - dy * sin) * step, y: this.at.y + (dx * sin + dy * cos) * step }
      if (this.isFree(this.at, to)) {
        this.at = to
        return
      }
    }
    for (let far = 0.25; far <= BESIDE; far += 0.25) {
      for (const side of [far * CM, -far * CM]) {
        const beside = { x: this.at.x - dy * side, y: this.at.y + dx * side }
        if (!this.isFree(this.at, beside) || !this.isFree(beside, { x: beside.x + dx * CM, y: beside.y + dy * CM })) continue
        const part = Math.min(1, length / Math.abs(side))
        this.at = { x: this.at.x - dy * side * part, y: this.at.y + dx * side * part }
        return
      }
    }
  }

  private isFree(from: Spot, to: Spot) {
    return this.ground.sees(...whole(from), ...whole(to))
  }
}

export const metersTo = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y) / CM
const whole = ({ x, y }: Spot): [number, number] => [Math.round(x), Math.round(y)]
