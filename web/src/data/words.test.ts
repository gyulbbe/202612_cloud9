import { expect, it } from 'vitest'
import { besideOf, onClock, percent, points } from './words'

it('rounds numbers the same way everywhere', () => {
  expect(percent(0.786)).toBe('79%')
  expect(points(-0.16)).toBe('−16')
  expect(points(0.05)).toBe('+5')
  expect(points(-0.002)).toBe('0')
})

it('reads the clock like the players do', () => {
  // A round starts with 1:40 on it.
  expect([0, 35, 41, 100, 107].map(onClock)).toEqual(['1:40', '1:05', '0:59', '0:00', '0:00'])
})

it('says where on a site they plant, once the site has been named', () => {
  const beside = (place: string) => besideOf({ what: 'C', place })
  expect(beside('C Site')).toBeUndefined()
  expect(beside('C Site near C Window')).toBe('C Window')
  expect(beside('C Long')).toBe('C Long')
})
