import type { MapSheet, Order, Place, Solo } from '../data/types'
import { around, close, fit, type Frame } from '../night/camera'
import { Drill, type Current } from '../night/drill'
import type { Look, Scene } from '../night/Night'
import type { Brush } from '../night/paint'
import { canSee, Others, SIGHT, viewFrom } from '../night/people'
import { filmed, type Extra } from '../night/tracks'
import { metersTo, Walker } from '../night/walker'
import { groundOf, RULES, standInFor, type Ground, type Spot, type StandIn } from '../rehearsal'

/** What the scenes write on the map. */
export interface Names {
  place: (label: string) => string
  agent: (id: string) => string
  ability: (id: string) => string
}

/** Everything that all scenes share: the round, the map, and who was there. */
export class Stage {
  readonly ground: Ground
  readonly team: Extra[]
  readonly opponents: Extra[]
  /** The seat of whoever sits at this screen. */
  readonly me: number
  readonly standIn: StandIn
  names: Names

  constructor(
    readonly solo: Solo,
    readonly sheet: MapSheet,
    names: Names,
  ) {
    this.names = names
    this.ground = groundOf(sheet)
    this.team = solo.team.map(filmed)
    this.opponents = solo.opponents.map(filmed)
    this.me = solo.team.findIndex((p) => p.agent === solo.rehearsal.habits[solo.habit]!.agent)
    this.standIn = standInFor(this.seat)
  }

  get round() {
    return this.solo.rehearsal.rounds[0]!
  }
  get seat() {
    return this.round.seats[this.me]!
  }
  get film() {
    return this.team[this.me]!
  }
  get mates() {
    return this.team.filter((_, i) => i !== this.me)
  }
  whole(frame: Frame): Look {
    return fit(this.sheet.box, frame)
  }

  /** Who of the other side came face to face with this seat first, and in which second. */
  get duel(): { who: Extra; second: number } {
    const first = (who: Extra) => {
      for (let s = 0; s < RULES.ends; s += 0.5) if (canSee(this.ground, who.whereAt(s), this.film.whereAt(s), MET)) return s
      return RULES.ends
    }
    return this.opponents.map((who) => ({ who, second: first(who) })).toSorted((a, b) => a.second - b.second)[0]!
  }

  /** On the way from where the team comes in, a few steps before the first thing to put down. */
  get entrance(): Spot {
    const first = this.seat.setUp[0]
    const spawn = this.sheet.callouts.find((c) => c.label === (this.solo.rehearsal.side === 'defense' ? 'Defender Spawn' : 'Attacker Spawn'))
    if (!first || !spawn) return this.seat.start
    const walker = new Walker(this.ground, first)
    walker.go(spawn)
    walker.step(APPROACH / RULES.metersPerSecond)
    return walker.at
  }
}

/** Meters from there to the first thing to put down. */
const APPROACH = 11
/** Close enough to read each other's name. */
const MET = 22

const COURSE = [12, 8]
/** How far a ring has grown that spreads once in so many seconds. */
const breath = (time: number, seconds = 1.6) => (time % seconds) / seconds

/** Before anybody has sat down: the round runs by itself, a little faster than life. */
export class Waiting implements Scene {
  private second = 0
  constructor(
    private readonly stage: Stage,
    private readonly still: boolean,
  ) {}

  direct(seconds: number, frame: Frame): Look {
    this.second = this.still ? 14 : (this.second + seconds * 1.7) % 31
    return this.stage.whole(frame)
  }

  paint(brush: Brush) {
    const { stage, second } = this
    const at = stage.film.whereAt(second)
    // The loop has no seam that anybody sees: it fades out and in again.
    const alpha = this.still ? 1 : Math.min(1, second / 1.2, (31 - second) / 1.2)
    brush.clear()
    brush.plan()
    brush.light(at, viewFrom(stage.ground, at), SIGHT, 'you', alpha)
    brush.names(stage.names.place, {})
    for (const mate of stage.mates) brush.dot(mate.whereAt(second), { color: 'mate', size: 5.5, alpha: 0.75 * alpha })
    brush.dot(at, { color: 'you', size: 8, alpha, pulse: breath(brush.time) })
  }
}

/** So many meters of the map around somebody who plays. */
const CLOSE_UP = 46
/** Between the setup and the round, for a look at where they have to wait. */
export const PAUSE = 3

/** The seat itself: the setup without hurry, then the round by the clock of the voice. */
export class Playing implements Scene {
  readonly drill: Drill
  phase: 'setup' | 'pause' | 'round' | 'over' = 'setup'
  /** Seconds since the phase began. In the round it is the second of the round. */
  second = 0
  private readonly others: Others
  private course: Spot[] = []
  private charted = 0

  constructor(
    private readonly stage: Stage,
    /** The second of the round, by the voice. */
    private readonly clock: () => number,
    private readonly on: (event: 'placed' | 'pause' | 'round' | 'over') => void,
  ) {
    this.drill = new Drill(stage.seat, stage.ground, stage.entrance)
    this.others = new Others(stage.ground, stage.opponents)
  }

  /** What the voice wants during the round. */
  get current(): Current | undefined {
    return this.phase === 'round' ? this.drill.current(this.second) : undefined
  }

  /** Where they have to go now. */
  get goal(): Order | undefined {
    return this.phase === 'setup' ? this.drill.next : this.current?.order
  }

  get there(): boolean {
    const goal = this.goal
    return goal !== undefined && metersTo(this.drill.me.at, goal) <= (goal.what ? RULES.meters : 1.5)
  }

  /** Uses what is asked for, if it is asked for now and here. */
  act(): boolean {
    this.drill.touched()
    if (this.phase === 'round') return this.drill.act(this.second)
    if (this.phase !== 'setup' || !this.drill.act()) return false
    this.placed()
    return true
  }

  private placed() {
    this.drill.me.stop()
    if (this.drill.next) this.on('placed')
    else this.to('pause')
  }

  private to(phase: 'pause' | 'round' | 'over') {
    this.phase = phase
    this.second = 0
    if (phase === 'round') this.drill.begin()
    this.on(phase)
  }

  steer(dx: number, dy: number) {
    this.drill.touched()
    this.drill.me.steer(dx, dy)
  }

  point(to: Spot) {
    this.drill.touched()
    this.drill.me.go(to)
  }

  direct(seconds: number, frame: Frame): Look {
    const { drill, stage } = this
    if (this.phase === 'setup') {
      const before = drill.uses.length
      drill.prepare(seconds)
      if (drill.uses.length > before) this.placed()
    } else if (this.phase === 'pause') {
      this.second += seconds
      if (this.second > PAUSE) this.to('round')
    }
    if (this.phase === 'round') {
      this.second = this.clock()
      drill.play(this.second, seconds)
      this.others.look(this.second, [drill.me.at, ...stage.mates.map((m) => m.whereAt(this.second))])
      if (this.second >= drill.ends) this.to('over')
    }
    if (this.phase === 'pause') return { ...close(stage.seat.start, CLOSE_UP * 1.25, frame), quickness: 3 }
    // A little ahead, towards where they have to go.
    const at = drill.me.at
    const goal = this.goal ?? at
    const lead = Math.min(1, 900 / Math.max(1, Math.hypot(goal.x - at.x, goal.y - at.y))) * 0.8
    return { ...close({ x: at.x + (goal.x - at.x) * lead, y: at.y + (goal.y - at.y) * lead }, CLOSE_UP, frame), quickness: 2.5 }
  }

  paint(brush: Brush) {
    const { stage, drill, phase, second } = this
    const me = phase === 'pause' ? stage.seat.start : drill.me.at
    brush.clear()
    brush.plan()
    brush.light(me, viewFrom(stage.ground, me), SIGHT, 'you', 1)
    brush.names(stage.names.place, { sites: 0.35, places: 0.6 })
    for (const use of drill.uses) this.used(brush, use.what, use)
    this.target(brush, me)
    for (const mate of stage.mates) brush.dot(mate.whereAt(phase === 'round' || phase === 'over' ? second : 0), { color: 'mate', label: stage.names.agent(mate.agent) })
    if (phase === 'round' || phase === 'over') this.others.paint(brush, second, (o) => stage.names.agent(o.agent))
    brush.dot(me, { color: 'you', size: 9, label: stage.names.agent(stage.seat.agent), pulse: breath(brush.time) })
  }

  private target(brush: Brush, me: Spot) {
    const goal = this.goal
    if (!goal) return
    // The way is worth looking for only now and then, and not at all for a few steps.
    if (brush.time - this.charted > 0.12) {
      this.charted = brush.time
      const way = this.stage.ground.way(Math.round(me.x), Math.round(me.y), goal.x, goal.y)
      this.course = way ? Array.from({ length: way.length / 2 }, (_, i) => ({ x: way[2 * i]!, y: way[2 * i + 1]! })) : []
    }
    if (!this.there) brush.way([me, ...this.course.slice(1)], { color: 'you', alpha: 0.75, dash: COURSE, moved: brush.time * 40 })
    brush.ring(goal, goal.what ? RULES.meters : 1.5, { color: 'you', width: this.there ? 3 : 2, alpha: this.there ? 1 : 0.7 }, this.there ? 0.14 : 0.06)
    if (goal.what && goal.facing !== undefined) brush.arrow(goal, goal.facing, 16, 44, 'you', 0.9)
  }

  private used(brush: Brush, what: string, at: Spot) {
    const order = [...this.stage.seat.setUp, ...this.stage.seat.orders].find((o) => o.what === what)
    // Whoever stands on it covers its name with their own.
    mark(brush, this.stage, at, what, order?.facing, 'you', 1, metersTo(this.drill.me.at, at) > 2.5)
  }
}

/** Where an ability was used and which way they looked. The film does not say where it landed. */
function mark(brush: Brush, stage: Stage, at: Spot, what: string, facing: number | undefined, color: 'you' | 'real', alpha = 1, label = true) {
  if (facing !== undefined) {
    brush.wall(at, facing, what, color, 0.28 * alpha)
    brush.arrow(at, facing, 9, 30, color, alpha)
  }
  brush.dot(at, { color, size: 4.5, alpha, label: label ? stage.names.ability(what) : undefined })
}

/** The same round twice: what the player did, and what somebody did who heard it from a voice. */
export class Comparing implements Scene {
  private shown = 0
  private readonly box: [number, number, number, number]
  private readonly real: Spot[]
  constructor(
    private readonly stage: Stage,
    readonly drill: Drill,
    still: boolean,
  ) {
    this.real = Array.from({ length: Math.ceil(drill.ends * 5) + 1 }, (_, i) => stage.film.whereAt(i / 5))
    this.box = around([...this.real, ...drill.trail, ...drill.uses, ...stage.seat.setUp], 500)
    if (still) this.shown = 1
  }

  direct(seconds: number, frame: Frame): Look {
    this.shown = Math.min(1, this.shown + seconds / 2.6)
    return { ...fit(this.box, frame), quickness: 2.5 }
  }

  paint(brush: Brush) {
    const { stage, drill, real, shown } = this
    const upTo = Math.max(2, Math.round(real.length * shown))
    brush.clear()
    brush.plan()
    brush.names(stage.names.place, { sites: 0.3, places: 0.45 })
    const orders = [...stage.seat.setUp, ...stage.seat.orders].filter((o) => o.what)
    for (const o of orders) brush.ring(o, RULES.meters, { color: 'real', width: 1.2, alpha: 0.35, dash: [3, 5] })
    brush.way(drill.trail, { color: 'you', width: 3.5, alpha: 0.95 })
    brush.way(real.slice(0, upTo), { color: 'real', width: 2 })
    for (const use of drill.uses) mark(brush, stage, use, use.what, undefined, 'you', 1, false)
    orders.forEach((o, i) => mark(brush, stage, o, o.what!, o.facing, 'real', Math.min(1, Math.max(0, shown * 4 - i))))
    if (shown < 1) brush.dot(real[Math.min(upTo, real.length) - 1]!, { color: 'real', size: 7 })
  }
}

/** The other side joins the round so many seconds before the two would meet. */
const RUN_UP = 12
/** Seconds for reading what to do. */
const READING = 5

export interface Meeting {
  who: Extra
  seat: number
  second: number
  place: string
}

/** The same round once more, from the other side: they do what they did, and somebody walks into them. */
export class Attacking implements Scene {
  readonly me: Walker
  second: number
  met?: Meeting
  /** Nobody has touched anything yet, so the clock waits. */
  begun = false
  private waited = 0
  private readonly lead: Extra
  private alone = false
  private readonly others: Others

  constructor(private readonly stage: Stage) {
    const { who, second } = stage.duel
    this.lead = who
    this.second = Math.max(0, Math.floor(second) - RUN_UP)
    this.me = new Walker(stage.ground, who.whereAt(this.second))
    this.others = new Others(stage.ground, stage.team)
  }

  get over(): boolean {
    return this.met !== undefined || this.second >= RULES.ends
  }

  private touched() {
    this.begun = true
    this.alone = false
  }
  steer(dx: number, dy: number) {
    if (dx || dy) this.touched()
    this.me.steer(dx, dy)
  }
  point(to: Spot) {
    this.touched()
    this.me.go(to)
  }

  direct(seconds: number, frame: Frame): Look {
    if (this.met) return { ...fit(around([this.me.at, this.met.who.whereAt(this.second)], 700), frame), quickness: 3 }
    if (!this.begun) {
      this.waited += seconds
      if (this.waited > READING) this.begun = this.alone = true
    } else if (this.second < RULES.ends) {
      this.second = Math.min(RULES.ends, this.second + seconds)
      if (this.alone) this.me.at = this.lead.whereAt(this.second)
      else this.me.step(seconds)
      this.others.look(this.second, [this.me.at])
      const seat = this.stage.team.findIndex((d) => canSee(this.stage.ground, this.me.at, d.whereAt(this.second), MET))
      if (seat >= 0) this.met = { who: this.stage.team[seat]!, seat, second: this.second, place: this.nearest(this.stage.team[seat]!.whereAt(this.second)) }
    }
    return { ...close(this.me.at, CLOSE_UP * 1.1, frame), quickness: 3 }
  }

  private nearest(at: Spot): string {
    const { callouts } = this.stage.sheet
    return callouts.toSorted((a, b) => metersTo(a, at) - metersTo(b, at))[0]!.label
  }

  paint(brush: Brush) {
    const { stage, second } = this
    brush.clear()
    brush.plan()
    brush.light(this.me.at, viewFrom(stage.ground, this.me.at), SIGHT, 'you', 1)
    brush.names(stage.names.place, { sites: 0.6, places: 0.5 })
    if (this.met) brush.way([this.me.at, this.met.who.whereAt(second)], { color: 'real', alpha: 0.6, dash: [2, 6] })
    this.others.paint(brush, second, (o) => (this.met?.who === o ? o.player : stage.names.agent(o.agent)), 'real')
    brush.dot(this.me.at, { color: 'you', size: 9, pulse: breath(brush.time) })
  }
}

/** Seconds from one answer to the next. */
const FALLS = 0.38

/** One question about the match after that evening: where will it come from? Then the real answers fall in, one round after the other. */
export class Asking implements Scene {
  guess?: Spot
  /** How many answers have been given. */
  told = 0
  private since = 0
  constructor(
    private readonly stage: Stage,
    private readonly still: boolean,
  ) {}

  get answers(): (Place | null)[] {
    return this.stage.solo.answers
  }
  /** How many of them came from where somebody pointed. */
  get right(): number {
    return this.answers.filter((a) => a && this.guess && metersTo(a, this.guess) <= RULES.meters).length
  }
  point(to: Spot) {
    if (this.guess) return
    const [x, y] = this.stage.ground.nearest(Math.round(to.x), Math.round(to.y))
    this.guess = { x: x!, y: y! }
    if (this.still) this.told = this.answers.length
  }

  direct(seconds: number, frame: Frame): Look {
    if (this.guess && this.told < this.answers.length) {
      this.since += seconds
      if (this.since > (this.told ? FALLS : 0.9)) {
        this.since = 0
        this.told++
      }
    }
    const points = this.answers.filter((a) => a !== null)
    return { ...(this.guess ? fit(around([...points, this.guess], 900), frame) : this.stage.whole(frame)), quickness: 2.5 }
  }

  paint(brush: Brush) {
    const { stage, guess, told } = this
    brush.clear()
    brush.plan()
    brush.names(stage.names.place, { sites: 0.6, places: guess ? 0.55 : 0 })
    if (guess) brush.ring(guess, RULES.meters, { color: 'you', width: 2.5 }, 0.16)
    // One dot for every place, and how often it came from there.
    const { habits } = stage.solo.rehearsal
    const usual = habits[stage.solo.habit]!
    const places = new Map<string, { at: Spot; n: number; last: number }>()
    this.answers.slice(0, told).forEach((a, i) => {
      if (!a) return
      const isUsual = stage.solo.seen[i] === '1'
      const label = isUsual ? usual.place : a.label
      const place = places.get(label) ?? { at: isUsual ? usual : a, n: 0, last: i }
      places.set(label, { ...place, n: place.n + 1, last: i })
    })
    for (const [label, { at, n, last }] of places) {
      const falls = last === told - 1 && told < this.answers.length
      brush.dot(at, { color: 'real', size: 9 + 4 * Math.sqrt(n), inside: String(n), label: stage.names.place(label), pulse: falls ? Math.min(1, this.since / FALLS) : undefined })
    }
  }
}
