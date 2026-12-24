import { describe, expect, it } from 'vitest'
import { brief, map, reel, spot } from '../test/made-up'
import { dotsOf, EVERYTHING, sampleOf, tallies } from './film'
import { habitsOf } from './model'

const m = map({ defense: { spots: [spot({ x: 1000, y: 2000 })], choices: [] } })
const habits = habitsOf(brief(), m, 'defense')

describe('film', () => {
  it('never shows a match from after the evening of the brief', () => {
    expect(dotsOf(reel, 'defense', EVERYTHING, habits, '2025-08-29').reduce((n, d) => n + d.n, 0)).toBe(4)
    expect(dotsOf(reel, 'defense', EVERYTHING, habits).reduce((n, d) => n + d.n, 0)).toBe(9)
    expect(sampleOf(reel, 'defense', EVERYTHING, '2025-08-29')).toEqual({ matches: 1, rounds: 9 })
  })

  it('knows which dots are part of a habit', () => {
    const dots = dotsOf(reel, 'defense', EVERYTHING, habits)
    expect(dots.map((d) => d.habit)).toEqual([0, -1, 0])
  })

  it('filters by player, utility, line-up, patch and clock', () => {
    const n = (f: Partial<typeof EVERYTHING>) => dotsOf(reel, 'defense', { ...EVERYTHING, ...f }, habits).length
    expect(n({ player: 'p2' })).toBe(1)
    expect(n({ what: 'toxic-screen' })).toBe(2)
    expect(n({ comp: 'cypher' })).toBe(1)
    expect(n({ patch: '11.0' })).toBe(2)
    expect(n({ bands: [false, true, true] })).toBe(1)
  })

  it('adds up who used what', () => {
    expect(tallies(dotsOf(reel, 'defense', EVERYTHING, habits))).toEqual([
      { player: 'p1', what: 'toxic-screen', n: 8 },
      { player: 'p2', what: 'cloudburst', n: 1 },
    ])
  })
})
