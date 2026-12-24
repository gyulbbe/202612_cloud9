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
}

const TRAVEL = 1100
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2)

/**
 * The film as a cloud of dots. Switching to the forecast pulls every dot that belongs to a habit into it and lets go of
 * the rest, so you can see how little of the film is left.
 */
export function Dots({ stage, dots, targets, gathered, spotlight, heat }: Props) {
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
      const size = Math.max(1.7, Math.min(3, stage.scale * 34))
      // One pass per look keeps canvas state changes rare.
      for (const loud of [false, true]) {
        g.fillStyle = loud ? echo : ink
        for (const d of dots) {
          const lit = spotlight ? d.player === spotlight.player && d.what === spotlight.what : t > 0 && d.habit >= 0
          if (lit !== loud) continue
          let [x, y] = stage.at(d.x, d.y)
          const target = d.habit >= 0 ? targets[d.habit] : undefined
          let alpha = heat ? Math.min(0.85, 0.12 + d.n * 0.07) : spotlight && !lit ? 0.1 : 0.42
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
          if (heat) {
            const w = Math.max(2, stage.scale * 100)
            g.fillRect(x - w / 2, y - w / 2, w, w)
          } else {
            g.beginPath()
            g.arc(x, y, size * Math.min(1.9, Math.sqrt(d.n)), 0, Math.PI * 2)
            g.fill()
          }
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
  }, [stage, dots, targets, gathered, spotlight, heat])

  return <canvas ref={ref} aria-hidden className="pointer-events-none absolute inset-0 size-full" />
}
