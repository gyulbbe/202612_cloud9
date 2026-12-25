import { useEffect, useRef } from 'react'
import type { Dot } from './film'
import type { Stage } from './stage'

interface Props {
  stage: Stage
  dots: Dot[]
  /** Where the dots of each habit go when only the habits are left. */
  targets: [number, number][]
  /** 0 = everything they did, 1 = only what they'll do again. */
  gathered: boolean
  /** Dots of this player and ability stand out. */
  spotlight?: { player: string; what: string }
  /** Operator film is time spent in a place, so it is drawn as heat. */
  heat: boolean
  /** Outline of the map. The heat stays inside it. */
  floor: string
}

const TRAVEL = 1100
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

/** From the sky to the ink: one hue, darker where more time was spent. */
const RAMP = [
  [88, 189, 243],
  [11, 99, 206],
  [7, 28, 51],
] as const

/** Time spent in a place, spread over the two meters around it. */
function heatOf(stage: Stage, dots: Dot[]): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  const w = (canvas.width = Math.round(stage.width))
  const h = (canvas.height = Math.round(stage.height))
  if (!dots.length) return canvas
  const field = new Float32Array(w * h)
  const reach = Math.max(6, Math.round(stage.scale * 420))
  const spread = 2 * (reach / 2.4) ** 2
  for (const d of dots) {
    const [cx, cy] = stage.at(d.x, d.y).map(Math.round) as [number, number]
    for (let y = Math.max(0, cy - reach); y <= Math.min(h - 1, cy + reach); y++) {
      for (let x = Math.max(0, cx - reach); x <= Math.min(w - 1, cx + reach); x++) {
        const at = y * w + x
        field[at] = field[at]! + d.n * Math.exp(-((x - cx) ** 2 + (y - cy) ** 2) / spread)
      }
    }
  }
  const most = field.reduce((a, b) => Math.max(a, b), 0)
  const g = canvas.getContext('2d')!
  const image = g.createImageData(w, h)
  field.forEach((v, i) => {
    // The square root keeps the quieter places visible next to the favorite one.
    const share = Math.sqrt(v / most)
    if (share < 0.08) return
    const step = Math.min(share * 2, 1.999)
    const [from, to] = [RAMP[Math.floor(step)]!, RAMP[Math.floor(step) + 1]!]
    for (let c = 0; c < 3; c++) image.data[i * 4 + c] = from[c]! + (to[c]! - from[c]!) * (step % 1)
    image.data[i * 4 + 3] = 255 * Math.min(0.88, share * 1.6)
  })
  g.putImageData(image, 0, 0)
  return canvas
}

/**
 * The film as a cloud of dots. Switching to the forecast pulls every dot that belongs to a habit into it and drops
 * the rest, so you can see how little of the film is left.
 */
export function Dots({ stage, dots, targets, gathered, spotlight, heat, floor }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const progress = useRef(gathered ? 1 : 0)

  useEffect(() => {
    const canvas = ref.current!
    const { width, height } = stage
    if (!width) return
    const ratio = window.devicePixelRatio || 1
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
    const g = canvas.getContext('2d')!
    g.scale(ratio, ratio)
    const css = getComputedStyle(canvas)
    const ink = css.getPropertyValue('--color-ink')
    const echo = css.getPropertyValue('--color-echo')

    const draw = (t: number) => {
      g.clearRect(0, 0, width, height)
      if (t >= 1) return
      if (heat) {
        const outline = new Path2D()
        outline.addPath(new Path2D(floor), new DOMMatrix([stage.scale, 0, 0, stage.scale, stage.left, stage.top]))
        g.save()
        g.clip(outline, 'evenodd')
        g.globalAlpha = 1 - t
        g.drawImage(heatOf(stage, spotlight ? dots.filter((d) => d.player === spotlight.player) : dots), 0, 0, width, height)
        g.restore()
        return
      }
      const size = Math.max(1.7, Math.min(3, stage.scale * 34))
      // One pass per look keeps canvas state changes rare.
      for (const loud of [false, true]) {
        g.fillStyle = loud ? echo : ink
        for (const d of dots) {
          const lit = spotlight ? d.player === spotlight.player && d.what === spotlight.what : t > 0 && d.habit >= 0
          if (lit !== loud) continue
          let [x, y] = stage.at(d.x, d.y)
          const target = d.habit >= 0 ? targets[d.habit] : undefined
          let alpha = spotlight && !lit ? 0.1 : 0.42
          if (target) {
            x += (target[0] - x) * t
            y += (target[1] - y) * t
            if (loud) alpha = Math.min(1, alpha + t * 0.4)
          } else if (t > 0) {
            alpha *= Math.max(0, 1 - t * 1.6)
            y += t * t * 26
          }
          if (alpha <= 0) continue
          g.globalAlpha = alpha
          g.beginPath()
          g.arc(x, y, size * Math.min(1.9, Math.sqrt(d.n)), 0, Math.PI * 2)
          g.fill()
        }
      }
      g.globalAlpha = 1
    }

    const goal = gathered ? 1 : 0
    const from = progress.current
    if (from === goal || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      progress.current = goal
      draw(goal)
      return
    }
    let frame = 0
    let start = 0
    const tick = (now: number) => {
      start ||= now
      const share = Math.min(1, (now - start) / TRAVEL)
      progress.current = from + (goal - from) * share
      draw(ease(progress.current))
      if (share < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [stage, dots, targets, gathered, spotlight, heat, floor])

  // Paper does not wait for the last dots to arrive.
  return <canvas ref={ref} aria-hidden className={`pointer-events-none absolute inset-0 size-full object-contain ${gathered ? 'print:hidden' : ''}`} />
}
