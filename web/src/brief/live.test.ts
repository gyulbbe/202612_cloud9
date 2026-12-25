import { describe, expect, it } from 'vitest'
import { HALF, hasMarkAt, markRound, roundsOf, toCome } from './live'

describe('live rounds', () => {
  const firstHalf = `1${'.'.repeat(HALF - 1)}`

  it('keeps old marks and extends through a sparse overtime round', () => {
    expect(markRound(firstHalf, 13, '0')).toBe(`${firstHalf}.0`)
  })

  it('counts twelve rounds until a later one has an answer', () => {
    expect(roundsOf({ old: firstHalf })).toBe(HALF)
    expect(roundsOf({ old: `${firstHalf}${'.'.repeat(4)}` })).toBe(HALF)
    expect(roundsOf({ old: markRound(firstHalf, 12, '1') })).toBe(HALF + 1)
  })

  it('knows when the last visible round has an answer', () => {
    expect(hasMarkAt({ old: firstHalf }, HALF - 1)).toBe(false)
    expect(hasMarkAt({ old: markRound(firstHalf, HALF - 1, '0') }, HALF - 1)).toBe(true)
  })

  it('does not count more rounds than exist', () => {
    expect(toCome(13, 14)).toBe(0)
    expect(toCome(15, 14)).toBe(1)
  })
})