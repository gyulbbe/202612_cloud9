import { useEffect, useRef } from 'react'
import type { MapSheet } from '../data/types'
import type { Stage } from './stage'

/** A4 in landscape inside the margins that app.css sets: the map on the left, the brief in two columns on the right. In CSS pixels. */
const MAP = { width: 456, height: 597 }
const BRIEF = { width: 590, height: 700 }

/** One sheet of paper per map and side, however much there is to say: the fuller the brief, the smaller the print. */
export function useOneSheet() {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const fit = () => {
      const el = ref.current
      if (!el) return
      // The browser asks before it lays out the page for printing, so we try the paper on for size, without what stays off it.
      const leftOut = [...el.querySelectorAll<HTMLElement>('.print\\:hidden')]
      for (const e of leftOut) e.hidden = true
      let size = 0.8
      do {
        size -= 0.02
        el.style.cssText = `position:absolute;height:auto;padding:0 0 0 1.75rem;columns:2;column-gap:2rem;width:${BRIEF.width / size}px`
      } while (size > 0.4 && el.scrollHeight * size > BRIEF.height)
      el.style.cssText = `--print:${size.toFixed(2)}`
      for (const e of leftOut) e.hidden = false
    }
    window.addEventListener('beforeprint', fit)
    return () => window.removeEventListener('beforeprint', fit)
  }, [])
  return ref
}

/** Room for marks that lie on the edge of the map. */
const EDGE = 12

/** On paper the picture shrinks as a whole, sky included. This is how much larger the map can be without it. */
export function enlarged(stage: Stage, box: MapSheet['box']): number {
  const shrunk = Math.min(MAP.width / stage.width, MAP.height / stage.height) * stage.scale
  return Math.min((MAP.width - 2 * EDGE) / (box[2] * shrunk), (MAP.height - 2 * EDGE) / (box[3] * shrunk))
}
