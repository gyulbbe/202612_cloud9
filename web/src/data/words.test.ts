import { expect, it } from 'vitest'
import { abilityLingo, abilityName, agentName, count, longDate, percent, placeLine, points } from './words'

it('says things the way a coach would', () => {
  expect(agentName('kay/o')).toBe('KAY/O')
  expect(agentName(undefined)).toBe('')
  expect(abilityLingo('trapwire')).toBe('trip')
  expect(abilityLingo('brand-new-thing')).toBe('brand new thing')
  expect(abilityName('fault-line')).toBe('Breach stun')
  expect(abilityName('brand-new-thing')).toBe('Brand new thing')
  expect(placeLine('trapwire', 'A Main')).toBe('at A Main')
  expect(placeLine('toxic-screen', 'B Site')).toBe('from B Site')
  expect(percent(0.786)).toBe('79%')
  expect(points(-0.16)).toBe('−16')
  expect(points(0.05)).toBe('+5')
  expect(points(-0.002)).toBe('0')
  expect(count(1, 'match', 'matches')).toBe('1 match')
  expect(count(1983, 'map')).toBe('1,983 maps')
  expect(longDate('2025-08-29')).toBe('Aug 29, 2025')
})
