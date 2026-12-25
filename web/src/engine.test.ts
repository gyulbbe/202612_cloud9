import { describe, expect, it } from 'vitest'
import { after, asked, expected, inRoundsWith, verdictOf } from './engine'

const seed = { p: 0.6, league: 0.1, certainty: 8, rounds: 40, matches: 5 }

describe('the Kotlin engine in the browser', () => {
  it('continues from the forecast the pipeline printed', () => {
    expect(after(seed, '').probability).toBeCloseTo(0.6, 12)
    expect(verdictOf(after(seed, ''))).toBe('LIKELY')
  })

  it('moves with every round, and by the amount the maths says', () => {
    // (8 x 0.6 + 3 seen) / (8 + 4 rounds)
    expect(after(seed, '1101').probability).toBeCloseTo(7.8 / 12, 12)
    expect(after(seed, '0000').probability).toBeCloseTo(4.8 / 12, 12)
  })

  it('ignores rounds in which the question never came up', () => {
    expect(asked('1-0-')).toBe('10')
    expect(after(seed, '-1--').probability).toBeCloseTo(after(seed, '1').probability, 12)
    expect(after(seed, '1..0').probability).toBeCloseTo(after(seed, '10').probability, 12)
  })

  it('expects less on an eco, and holds an eco less against them', () => {
    const trip = { ...seed, shifts: [-0.7, -1.4, -0.1, 0.2] }
    const [eco, full] = [1, 3]
    const chance = (money?: number) => inRoundsWith(money, trip, after(trip, '')).probability
    expect(chance()).toBeCloseTo(0.6, 12)
    expect(chance(eco)).toBeLessThan(0.3)
    expect(chance(full)).toBeGreaterThan(0.6)
    expect(after(trip, '0', [eco]).probability).toBeGreaterThan(after(trip, '0', [full]).probability)
    expect(after(trip, '0', [undefined]).probability).toBeCloseTo(after(seed, '0').probability, 12)
  })

  it('counts another mark when the answer is one of several sites', () => {
    expect(after(seed, '2212', [], '2').probability).toBeCloseTo((4.8 + 3) / 12, 12)
  })

  it('gives a range that narrows as rounds run out', () => {
    const width = (rounds: number) => {
      const [low, high] = expected(after(seed, ''), rounds)
      return high - low
    }
    expect(width(12)).toBeGreaterThan(width(4))
    expect(expected(after({ ...seed, p: 1, league: 1 }, ''), 3)).toEqual([3, 3])
  })
})
