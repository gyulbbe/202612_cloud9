import { useMemo } from 'react'
import { useLanguage } from '../language/Languages'
import type { Spot } from '../rehearsal'
import type { Brush, Dot } from './paint'

/** What the scenes write on the map. */
export interface Names {
  place: (label: string) => string
  agent: (id: string) => string
  ability: (id: string) => string
}

export function useNames(): Names {
  const t = useLanguage()
  return useMemo(() => ({ place: t.place, agent: t.agent, ability: t.ability }), [t])
}

/** How far a ring has grown that spreads once in so many seconds. */
export const breath = (time: number, seconds = 1.6) => (time % seconds) / seconds

interface Mark extends Spot {
  what: string
  /** Which way they looked. */
  facing?: number
}

/** Where an ability was used and which way they looked. The film does not say where it landed. */
export function mark(brush: Brush, { what, facing, ...at }: Mark, look: Dot) {
  const { color, alpha = 1 } = look
  if (facing !== undefined) {
    brush.wall(at, facing, what, color, 0.28 * alpha)
    brush.arrow(at, facing, 9, 30, color, alpha)
  }
  brush.dot(at, { size: 4.5, ...look })
}
