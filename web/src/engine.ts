import { resume, type LiveForecast } from 'dejavu-engine'
import type { Spot, Verdict } from './data/types'

export type { LiveForecast }

/** What a team can afford in a round, in the order in which the pipeline numbers it. */
export const MONEY = ['pistol', 'eco', 'half buy', 'full buy'] as const
export const PISTOL = 0
export const IN_ROUNDS = ['in pistol rounds', 'on ecos', 'on half buys', 'on full buys'] as const

/** What a forecast needs to continue from where the pipeline stopped. */
export type Seed = Pick<Spot, 'p' | 'league' | 'certainty' | 'rounds' | 'matches' | 'shifts'>

/** Rounds in which the question came up at all. A planter who did not plant tells us nothing. */
export const asked = (rounds: string) => rounds.replaceAll('-', '')

const shift = (seed: Seed, money: number | undefined) => (money === undefined ? 0 : (seed.shifts?.[money] ?? 0))

/**
 * The forecast after today's rounds so far, one character each. Rounds marked "-" or "." tell us nothing.
 * [money] is what they could afford in each of them, where we know it. The arithmetic is the Kotlin engine that was
 * graded on the league's matches; nothing is recomputed here.
 */
export function after(seed: Seed, today: string, money: (number | undefined)[] = [], mark = '1'): LiveForecast {
  return [...today].reduce(
    (f, c, i) => (c === '-' || c === '.' ? f : f.afterRound(c === mark, shift(seed, money[i]))),
    resume(seed.p, seed.league, seed.certainty, seed.rounds, seed.matches),
  )
}

/** The same forecast for a round in which they can afford this much. */
export const inRoundsWith = (money: number | undefined, seed: Seed, f: LiveForecast) => f.inRoundsWith(shift(seed, money))

/** "9–11 of 12": the range that should hold four times out of five. */
export function expected(f: LiveForecast, rounds: number): string {
  if (rounds <= 0) return ''
  const [low = 0, high = 0] = f.range(rounds, 0.8)
  return low === high ? `${low} of ${rounds}` : `${low}–${high} of ${rounds}`
}

export const verdictOf = (f: LiveForecast) => f.verdict as Verdict
