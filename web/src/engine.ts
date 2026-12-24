import { resume, type LiveForecast } from 'dejavu-engine'
import type { Spot, Verdict } from './data/types'

export type { LiveForecast }

/** What a forecast needs to continue from where the pipeline stopped. */
export type Seed = Pick<Spot, 'p' | 'league' | 'certainty' | 'rounds' | 'matches'>

/** Rounds in which the question came up at all. A planter who did not plant tells us nothing. */
export const asked = (rounds: string) => rounds.replaceAll('-', '')

/**
 * The forecast after today's rounds so far.
 * The arithmetic is the Kotlin engine that was graded on the league's matches; nothing is recomputed here.
 */
export function after(seed: Seed, today: string, mark = '1'): LiveForecast {
  const start = resume(seed.p, seed.league, seed.certainty, seed.rounds, seed.matches)
  const counted = asked(today)
  return counted ? start.afterSeeing([...counted].filter((c) => c === mark).length, counted.length) : start
}

/** "9–11 of 12": the range that should hold four times out of five. */
export function expected(f: LiveForecast, rounds: number): string {
  if (rounds <= 0) return ''
  const [low = 0, high = 0] = f.range(rounds, 0.8)
  return low === high ? `${low} of ${rounds}` : `${low}–${high} of ${rounds}`
}

export const verdictOf = (f: LiveForecast) => f.verdict as Verdict
