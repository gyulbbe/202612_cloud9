import { describe, expect, it } from 'vitest'
import { HALF, marksIn, roundsIn, withMark } from './live'

describe('a side with overtime', () => {
  const yesInRoundOne = `1${'.'.repeat(HALF - 1)}`

  it('has twelve rounds until somebody speaks about a later one', () => {
    expect(roundsIn({})).toBe(HALF)
    expect(roundsIn({ smoke: yesInRoundOne })).toBe(HALF)
    expect(roundsIn(withMark({ smoke: yesInRoundOne }, HALF, '0', ['smoke']))).toBe(HALF + 1)
  })

  it('has one round less when that is taken back', () => {
    const played = withMark({}, HALF, '1', ['smoke'])
    expect(roundsIn(withMark(played, HALF, '.', ['smoke']))).toBe(HALF)
  })

  it('can always be asked about the round after the last, for every habit', () => {
    const sheet = withMark({ smoke: yesInRoundOne }, HALF, '1', ['wire'])
    expect(marksIn(sheet, 'smoke')).toBe(`${yesInRoundOne}..`)
    expect(marksIn(sheet, 'wire')).toBe(`${'.'.repeat(HALF)}1.`)
    expect(marksIn(sheet, 'dart')).toBe('.'.repeat(HALF + 2))
  })
})
