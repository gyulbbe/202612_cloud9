import type { MapSheet, Order, Rehearsal, RehearsedRound } from '../data/types'
import { fit, reaching, type Box, type Frame } from '../night/camera'
import { breath, mark, type Names } from '../night/marks'
import type { Look, Scene } from '../night/Night'
import type { Brush } from '../night/paint'
import { told, type Extra } from '../night/tracks'
import { metersTo } from '../night/walker'
import { RULES } from '../rehearsal'

/** Seconds on screen: everything they put down before the round appears in these, then the round runs, then it stays for a moment. */
const BEFORE = 2.5
const AFTER = 2
/** The film runs faster than life, because nobody has to do anything here. */
const SPEED = 2
/** For so many seconds of the round one can read what somebody has just used. */
const READ = 4
/** On a map narrower than this, in pixels, there is only room for the names of the habits. */
const NARROW = 520
/** Some stand in a corner of their spawn where hardly anybody has walked, outside the plan. Centimeters around them, for their name. */
const CORNER = 700
/** Two names closer than this, in pixels, cover each other. */
const TIGHT = { x: 44, y: 14 }

interface Used extends Order {
  what: string
  /** The second at which it appears. */
  from: number
  agent: string
  /** One of the habits of this team. */
  usual: boolean
}

/** A whole round as the five stand-ins will play it, over and over, for the coach. */
export class Rehearsing implements Scene {
  /** The seat that somebody points at. */
  picked?: string
  private second = -BEFORE * SPEED
  private readonly cast: Extra[]
  private readonly uses: Used[]
  /** What the camera shows. It is the same for every round. */
  private readonly box: Box

  constructor(
    sheet: MapSheet,
    { habits, rounds }: Rehearsal,
    round: RehearsedRound,
    private readonly names: Names,
    private readonly still: boolean,
  ) {
    this.cast = round.seats.map(told)
    const everything = rounds.flatMap((r) => r.seats.flatMap(({ setUp, orders }) => [...setUp, ...orders]))
    this.box = reaching(sheet.box, [...habits, ...everything], CORNER)
    const shown = round.habits.map((i) => habits[i]!)
    this.uses = round.seats.flatMap(({ agent, setUp, orders }) => {
      const use = (o: Order, from: number): Used => ({
        ...o,
        what: o.what!,
        from,
        agent,
        usual: shown.some((h) => h.agent === agent && h.what === o.what && metersTo(h, o) <= RULES.meters),
      })
      const steps = (-BEFORE * SPEED) / (setUp.length + 1)
      return [...setUp.map((o, i) => use(o, steps * (setUp.length - i))), ...orders.filter((o) => o.what).map((o) => use(o, o.at!))]
    })
  }

  /** Seconds into the round, for the clock beside the map. */
  get at(): number {
    return Math.min(RULES.ends, Math.max(0, this.still ? RULES.ends : this.second))
  }

  direct(seconds: number, frame: Frame): Look {
    this.second += seconds * SPEED
    if (this.second > RULES.ends + AFTER * SPEED) this.second = -BEFORE * SPEED
    return fit(this.box, frame)
  }

  paint(brush: Brush) {
    const { picked, names, at } = this
    const second = this.still ? RULES.ends : this.second
    brush.clear()
    brush.plan()
    brush.names(names.place, { sites: 0.45 })
    const pale = (agent: string) => (picked && picked !== agent ? 0.3 : 1)
    const spots = this.cast.map((one) => brush.camera.toScreen(one.whereAt(at)))
    const crowded = ([x, y]: [number, number], by: [number, number][]) => by.some(([a, b]) => Math.abs(a - x) < TIGHT.x && Math.abs(b - y) < TIGHT.y)
    for (const use of this.uses) {
      const age = second - use.from
      if (age < 0) continue
      const label = use.usual || use.agent === picked || (age < READ && brush.frame.width > NARROW) ? names.ability(use.what) : undefined
      mark(brush, use, {
        color: use.usual ? 'echo' : 'mate',
        alpha: pale(use.agent) * (label ? 1 : 0.45),
        label,
        over: crowded(brush.camera.toScreen(use), spots),
        pulse: age < 1.5 ? age / 1.5 : undefined,
      })
    }
    this.cast.forEach((one, i) => {
      const mine = one.agent === picked
      brush.dot(one.whereAt(at), {
        color: mine ? 'you' : 'real',
        size: mine ? 9 : 7,
        label: names.agent(one.agent),
        over: crowded(spots[i]!, spots.slice(0, i)),
        alpha: pale(one.agent),
        pulse: mine ? breath(brush.time) : undefined,
      })
    })
  }
}
