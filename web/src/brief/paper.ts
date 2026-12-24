import { useEffect, useRef } from 'react'
import type { MapSheet } from '../data/types'
import type { Stage } from './stage'

/** A4 in landscape inside the margins that app.css sets: the map on the left, the brief on the right. In CSS pixels. */
const MAP = { width: 540, height: 597 }
const BRIEF = { width: 506, height: 715 }

/** One sheet of paper per map and side, however much there is to say: the fuller the brief, the smaller the print. */
export function useOneSheet() {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const fit = () => {
      const el = ref.current
      if (!el) return
      // The browser asks before it lays out the page for printing, so we try the paper on for size.
      let size = 0.68
      do {
        size -= 0.02
        el.style.cssText = `position:absolute;height:auto;padding-block:0;width:${BRIEF.width / size}px`
      } while (size > 0.4 && el.scrollHeight * size > BRIEF.height)
      el.style.cssText = `--print:${size.toFixed(2)}`
    }
    window.addEventListener('beforeprint', fit)
    return () => window.removeEventListener('beforeprint', fit)
  }, [])
  return ref
}

/** On paper the picture shrinks as a whole, sky included. This is how much larger the map can be without it. */
export function enlarged(stage: Stage, box: MapSheet['box']): number {
  const shrunk = Math.min(MAP.width / stage.width, MAP.height / stage.height) * stage.scale
  return Math.min(MAP.width / (box[2] * shrunk), MAP.height / (box[3] * shrunk))
}
