import { expect, it } from 'vitest'
import { abilityLingo, agentName, percent, placeLine, points, shortDate } from './words'

it('says things the way a coach would', () => {
  expect(agentName('kay/o')).toBe('KAY/O')
  expect(agentName(undefined)).toBe('')
  expect(abilityLingo('trapwire')).toBe('trip')
  expect(abilityLingo('brand-new-thing')).toBe('brand new thing')
  expect(placeLine('trapwire', 'A Main')).toBe('at A Main')
  expect(placeLine('toxic-screen', 'B Site')).toBe('from B Site')
  expect(percent(0.786)).toBe('79%')
  expect(points(-0.16)).toBe('−16')
  expect(points(0.05)).toBe('+5')
  expect(shortDate('2025-08-29')).toBe('29 Aug')
})
