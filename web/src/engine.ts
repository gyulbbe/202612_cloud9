import { resume, type LiveForecast } from 'dejavu-engine'
import type { Spot, Verdict } from './data/types'

export type { LiveForecast }

/** What a team can afford in a round is a number, as in the pipeline: 0 in a pistol round, 1 on an eco, 2 on a half buy, 3 on a full buy. */
export const PISTOL = 0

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

/** In how many of that many rounds we expect it, from the first number to the second. That should hold four times out of five. */
export function expected(f: LiveForecast, rounds: number): [number, number] {
  const [low = 0, high = 0] = f.range(rounds, 0.8)
  return [low, high]
}

export const verdictOf = (f: LiveForecast) => f.verdict as Verdict
