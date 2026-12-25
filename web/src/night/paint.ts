import type { MapSheet } from '../data/types'
import { WALL_LENGTH } from '../data/words'
import type { Spot } from '../rehearsal'
import type { Camera, Frame } from './camera'

const NAMES = { night: 'night', floor: 'night-floor', line: 'night-line', mist: 'mist', real: 'cloud', you: 'you', mate: 'sky-pale', foe: 'foe', echo: 'echo' } as const
export type Color = keyof typeof NAMES
type Palette = Record<Color, string>

/** A canvas cannot use the classes of the page, so it asks the page for its colors. */
export function paletteOf(page: Element): Palette {
  const style = getComputedStyle(page)
  return Object.fromEntries(Object.entries(NAMES).map(([name, token]) => [name, style.getPropertyValue(`--color-${token}`).trim()])) as Palette
}

const plans = new WeakMap<MapSheet, Path2D>()
/** Everywhere that people walk. */
function planOf(sheet: MapSheet): Path2D {
  let plan = plans.get(sheet)
  if (!plan) plans.set(sheet, (plan = new Path2D(sheet.floor[0])))
  return plan
}

interface Line {
  color: Color
  width?: number
  alpha?: number
  /** Lengths of the dashes in pixels, and how far they have moved. */
  dash?: number[]
  moved?: number
}

export interface Dot {
  color: Color
  size?: number
  alpha?: number
  label?: string
  /** The name goes over it, because there is something else below. */
  over?: boolean
  /** Written on it. */
  inside?: string
  /** 0 to 1: how far a ring around it has grown. */
  pulse?: number
  hollow?: boolean
}

/** Draws on the map. Places are in centimeters on the map; widths, sizes and letters are in pixels on the screen. */
export class Brush {
  constructor(
    readonly g: CanvasRenderingContext2D,
    readonly camera: Camera,
    readonly sheet: MapSheet,
    readonly colors: Palette,
    readonly width: number,
    readonly height: number,
    readonly frame: Frame,
    /** Seconds since the page opened, for everything that moves by itself. */
    readonly time: number,
  ) {}

  private with(alpha: number, draw: () => void) {
    this.g.save()
    this.g.globalAlpha *= alpha
    draw()
    this.g.restore()
  }

  /** From here on, lengths are centimeters. */
  private onMap() {
    const [left, top] = this.camera.toScreen({ x: 0, y: 0 })
    this.g.translate(left, top)
    this.g.scale(this.camera.shot.scale, this.camera.shot.scale)
  }

  clear() {
    this.g.fillStyle = this.colors.night
    this.g.fillRect(0, 0, this.width, this.height)
  }

  /** The floor at night: just light enough to see where the walls are. */
  plan(alpha = 1) {
    const { g, colors, camera } = this
    const plan = planOf(this.sheet)
    this.with(alpha, () => {
      this.onMap()
      g.lineJoin = 'round'
      g.strokeStyle = colors.line
      g.lineWidth = 3 / camera.shot.scale
      g.stroke(plan)
      g.fillStyle = colors.floor
      g.fill(plan, 'evenodd')
    })
  }

  /** Everything that somebody sees from [at], lit up. */
  light(at: Spot, view: number[], meters: number, color: Color, strength: number) {
    const { g } = this
    this.with(strength, () => {
      this.onMap()
      g.clip(planOf(this.sheet), 'evenodd')
      g.beginPath()
      for (let i = 0; i < view.length; i += 2) g.lineTo(view[i]!, view[i + 1]!)
      g.closePath()
      const fade = g.createRadialGradient(at.x, at.y, 0, at.x, at.y, meters * 100)
      const tint = (part: number) => `color-mix(in srgb, ${this.colors[color]} ${part}%, transparent)`
      fade.addColorStop(0, tint(46))
      fade.addColorStop(0.3, tint(26))
      fade.addColorStop(1, tint(0))
      g.fillStyle = fade
      g.fill()
    })
  }

  way(corners: Spot[], { color, width = 2, alpha = 1, dash, moved = 0 }: Line) {
    const { g } = this
    if (corners.length < 2) return
    this.with(alpha, () => {
      g.beginPath()
      for (const c of corners) g.lineTo(...this.camera.toScreen(c))
      g.strokeStyle = this.colors[color]
      g.lineWidth = width
      g.lineJoin = g.lineCap = 'round'
      if (dash) {
        g.setLineDash(dash)
        g.lineDashOffset = -moved
      }
      g.stroke()
    })
  }

  /** A circle so many meters wide in every direction. [fill] is how much the floor inside it lights up. */
  ring(at: Spot, meters: number, { color, width = 2, alpha = 1, dash, moved = 0 }: Line, fill = 0) {
    const { g } = this
    const [x, y] = this.camera.toScreen(at)
    if (fill) {
      this.with(alpha * fill, () => {
        this.onMap()
        g.clip(planOf(this.sheet), 'evenodd')
        g.beginPath()
        g.arc(at.x, at.y, meters * 100, 0, Math.PI * 2)
        g.fillStyle = this.colors[color]
        g.fill()
      })
    }
    this.with(alpha, () => {
      g.beginPath()
      g.arc(x, y, meters * 100 * this.camera.shot.scale, 0, Math.PI * 2)
      g.strokeStyle = this.colors[color]
      g.lineWidth = width
      if (dash) {
        g.setLineDash(dash)
        g.lineDashOffset = -moved
      }
      g.stroke()
    })
  }

  /** Where somebody looks from [at], in degrees clockwise from the right. */
  arrow(at: Spot, facing: number, from: number, to: number, color: Color, alpha = 1) {
    const { g } = this
    const [x, y] = this.camera.toScreen(at)
    this.with(alpha, () => {
      g.translate(x, y)
      g.rotate((facing * Math.PI) / 180)
      g.strokeStyle = this.colors[color]
      g.lineWidth = 2.5
      g.lineCap = g.lineJoin = 'round'
      g.beginPath()
      g.moveTo(from, 0)
      g.lineTo(to, 0)
      g.moveTo(to - 7, -6)
      g.lineTo(to, 0)
      g.lineTo(to - 7, 6)
      g.stroke()
    })
  }

  /** A wall runs in a straight line from the player over everything. Only what is on the floor matters. */
  wall(at: Spot, facing: number, what: string, color: Color, alpha = 0.5) {
    const { g } = this
    const length = WALL_LENGTH[what]
    if (!length) return
    this.with(alpha, () => {
      this.onMap()
      g.clip(planOf(this.sheet), 'evenodd')
      g.translate(at.x, at.y)
      g.rotate((facing * Math.PI) / 180)
      g.fillStyle = this.colors[color]
      g.fillRect(0, -45, length, 90)
    })
  }

  dot(at: Spot, { color, size = 7, alpha = 1, label, over = false, inside, pulse, hollow }: Dot) {
    const { g } = this
    const [x, y] = this.camera.toScreen(at)
    this.with(alpha, () => {
      if (pulse !== undefined) {
        this.with(1 - pulse, () => {
          g.beginPath()
          g.arc(x, y, size + pulse * size * 2.4, 0, Math.PI * 2)
          g.strokeStyle = this.colors[color]
          g.lineWidth = 2
          g.stroke()
        })
      }
      g.beginPath()
      g.arc(x, y, size, 0, Math.PI * 2)
      g.fillStyle = hollow ? this.colors.night : this.colors[color]
      g.strokeStyle = hollow ? this.colors[color] : this.colors.night
      g.lineWidth = 2.5
      g.stroke()
      g.fill()
      if (label) this.text(x, over ? y - size - 11 : y + size + 12, label, { color, size: 12 })
      if (inside) this.text(x, y + 1, inside, { color: 'night', size: size * 1.15, weight: 850 })
    })
  }

  /** Letters at a place on the screen, with a dark edge so that they can be read over anything. */
  text(x: number, y: number, words: string, { color, size, weight = 650, alpha = 1, wide = false }: { color: Color; size: number; weight?: number; alpha?: number; wide?: boolean }) {
    const { g } = this
    this.with(alpha, () => {
      g.font = `${weight} ${size}px "Archivo Variable", ui-sans-serif, system-ui, sans-serif`
      g.fontStretch = wide ? 'expanded' : 'normal'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.strokeStyle = this.colors.night
      g.lineWidth = Math.max(3, size / 4)
      g.lineJoin = 'round'
      if (color !== 'night') g.strokeText(words, x, y)
      g.fillStyle = this.colors[color]
      g.fillText(words, x, y)
    })
  }

  /** The letters of the sites, and the names of the places around. */
  names(place: (label: string) => string, { sites = 0.5, places = 0 }: { sites?: number; places?: number }) {
    const { scale } = this.camera.shot
    for (const s of this.sheet.sites) {
      const [x, y] = this.camera.toScreen(s)
      this.text(x, y, s.label, { color: 'mist', size: Math.min(64, Math.max(26, 900 * scale)), weight: 900, alpha: sites, wide: true })
    }
    if (!places) return
    for (const c of this.sheet.callouts) {
      if (/ (Site|Spawn)$/.test(c.label)) continue
      this.text(...this.camera.toScreen(c), place(c.label), { color: 'mist', size: 11, weight: 600, alpha: places })
    }
  }
}
