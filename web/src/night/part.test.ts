import { describe, expect, it } from 'vitest'
import type { Seat } from '../data/types'
import { RULES } from '../rehearsal'
import { leftOf, Part } from './part'

const seat: Seat = {
  agent: 'viper',
  player: 'Nobody',
  start: { label: 'C Link', x: 0, y: 0 },
  setUp: [
    { what: 'poison-cloud', place: 'B Site', x: 0, y: 1500 },
    { what: 'toxic-screen', place: 'C Site', x: 0, y: 0 },
  ],
  orders: [
    { at: 0, place: 'C Garage', x: 900, y: 0, way: [0, 0, 900, 0] },
    { at: 20, what: 'snake-bite', place: 'C Garage', x: 900, y: 0 },
  ],
  leftOut: 0,
}

describe('what one seat hears in a round', () => {
  const part = new Part(seat)
  const [, , wall, , wait] = part.setUp

  it('goes through the setup one thing at a time, and then has them wait', () => {
    expect(part.setUp.slice(0, 5).map((p) => p.name)).toEqual(['from/b-site', 'use/poison-cloud', 'from/c-site', 'use/toxic-screen', 'wait/c-link'])
    expect([0, wall!.from - 0.1, wall!.from, wait!.from - 0.1, wait!.from, 999].map((second) => part.placing(second))).toEqual([0, 0, 1, 1, 2, 2])
  })

  it('says again what somebody has not caught, and not everything before it', () => {
    expect(part.again(0.5)).toBe(0)
    expect(part.again(wall!.from + 1)).toBe(wall!.from)
    expect(part.again(999)).toBe(wait!.from)
    expect(new Part({ ...seat, setUp: [] }).again(3)).toBe(0)
  })

  it('leaves more time for a way around the walls', () => {
    const before = [
      [0, 0, 0, 1500],
      [0, 1500, 5400, 1500, 5400, 0, 0, 0],
      [0, 0, 0, 0],
    ]
    const later = new Part({ ...seat, before })
    expect(later.setUp[2]!.from - wall!.from).toBeCloseTo(15 / RULES.metersPerSecond)
    expect(later.standIn.settled()).toBeGreaterThan(part.standIn.settled() + 20)
  })

  it('tells them before the round what comes in its first second', () => {
    expect(part.known.map((o) => o.place)).toEqual(['C Garage'])
    expect(part.setUp.at(-1)!.name).toBe('walk/c-garage')
    expect(part.round.some((p) => p.name === 'walk/c-garage')).toBe(false)
  })

  it('knows the order of the moment and how much time is left for it', () => {
    expect(part.current(-1)).toBeUndefined()
    expect(leftOf(undefined, 5)).toBe(0)
    const molly = part.current(20)!
    expect(molly.order.what).toBe('snake-bite')
    expect(molly.until).toBe(20)
    expect(leftOf(molly, molly.from)).toBe(1)
    expect(leftOf(molly, 20)).toBe(0)
  })

  it('counts down for whoever starts the voice by the clock of the buy phase', () => {
    expect(part.early.slice(0, 3).map((p) => p.name)).toEqual(['count/three', 'count/two', 'count/one'])
    const later = part.early.slice(3)
    expect(later.map((p) => p.name)).toEqual(part.round.map((p) => p.name))
    later.forEach((p, i) => expect(p.from - part.round[i]!.from).toBeCloseTo(RULES.lead))
  })
})
