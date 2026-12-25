import type { Spot } from './types'

/** Put down by hand. Everything else is thrown or cast from where the player stands. */
export const HAND_PLACED = new Set(['trapwire', 'spycam', 'alarmbot', 'turret', 'trademark', 'sonic-sensor', 'shear', 'arc-rose'])

/** How far the walls that run in a straight line reach, in centimeters. */
export const WALL_LENGTH: Record<string, number> = { 'toxic-screen': 6000, 'fast-lane': 4500, blaze: 2100 }

export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)
export const percent = (p: number) => `${Math.round(p * 100)}%`
/** Win probability in points: "−16" with a real minus sign. */
export const points = (p: number) => {
  const whole = Math.round(Math.abs(p) * 100)
  return whole ? `${p < 0 ? '−' : '+'}${whole}` : '0'
}

/** What the clock on the VOD shows this many seconds into a round. It starts at 1:40 and runs backward. */
export const onClock = (second: number) => {
  const left = Math.max(0, 100 - second)
  return `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
}

/** So close to the second that a tenth of a second would show as 0.0. */
export const isOnTime = (seconds: number) => Math.abs(seconds) < 0.05

export const dayOf = (iso: string) => new Date(`${iso}T00:00:00Z`)
export const daysBetween = (from: string, to: string) => Math.round((dayOf(to).getTime() - dayOf(from).getTime()) / 86_400_000)

/** What a plant is next to: "C Window" for "C Site near C Window". Nothing where the site says it all. */
export function besideOf({ what, place }: Pick<Spot, 'what' | 'place'>): string | undefined {
  const site = `${what} Site`
  return place.startsWith(site) ? place.slice(site.length).replace(/^ near /, '') || undefined : place
}
