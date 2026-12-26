import { describe, expect, it } from 'vitest'
import type { Practice, Rehearsal, Seat } from '../data/types'
import { passFor } from '../rehearse/deck'
import { askedOf, countOf, metBy } from './count'

const at = { x: 0, y: 0 }
const viper: Seat = {
  agent: 'viper',
  player: 'Nobody',
  start: { label: 'C Link', ...at },
  setUp: [{ what: 'poison-cloud', place: 'B Site', ...at }],
  orders: [
    { at: 8, place: 'C Garage', ...at, way: [0, 0, 0, 0] },
    { at: 20, what: 'snake-bite', place: 'C Garage', ...at },
  ],
  leftOut: 0,
}
const sova: Seat = { ...viper, agent: 'sova', player: 'Somebody', setUp: [], orders: [{ at: 2, what: 'recon-bolt', place: 'A Site', ...at }] }
const round = { match: 0, number: 1, won: true, habits: [], seats: [viper, sova] }
const deck = { rounds: [round, round] } as unknown as Rehearsal

const share = { met: 0.27, within: 0.01 }
const practice: Practice = {
  matches: 465,
  sides: 2442,
  uses: 230061,
  film: 0.57,
  listeners: { seats: 1, metersOff: 0, walks: 0, asked: 1, problems: 0, pauses: 0 },
  done: [0.5, 0.7, 1],
  sizes: [{ rounds: 2, any: share, similar: share, best: share, overSimilar: share, overBest: share, standIns: [{ partners: 2, met: [0.2, 0.3, 0.4], pass: 0.6 }, { partners: 1, met: [0.1, 0.15, 0.2] }] }],
}

describe('counting the orders of an evening', () => {
  it('asks in the order of the replay, and only about what can be seen in it', () => {
    const asked = askedOf(deck, ['viper', 'sova'])
    expect(asked.map((a) => `${a.round + 1} ${a.agent} ${a.order.what}`)).toEqual([
      '1 viper poison-cloud',
      '1 sova recon-bolt',
      '1 viper snake-bite',
      '2 viper poison-cloud',
      '2 sova recon-bolt',
      '2 viper snake-bite',
    ])
    expect(asked.slice(0, 3).map((a) => a.between)).toEqual([undefined, [0, 5], [17, 23]])
    expect(new Set(asked.map((a) => a.id)).size).toBe(6)
  })

  it('leaves out an empty seat, and keeps the answers for the others', () => {
    const some = askedOf(deck, ['viper'])
    expect(some).toHaveLength(4)
    expect(askedOf(deck, ['viper', 'sova'])).toEqual(expect.arrayContaining(some))
  })

  it('counts what was done, for every seat and every round', () => {
    const asked = askedOf(deck, ['viper', 'sova'])
    const count = countOf(asked, { [asked[0]!.id]: 1, [asked[1]!.id]: 0, [asked[3]!.id]: 1, 'of another evening': 1 })
    expect(count).toMatchObject({ done: 2, judged: 3, of: 6 })
    expect([...count.seats]).toEqual([['viper', [2, 2]], ['sova', [0, 1]]])
    expect(count.rounds).toEqual([[1, 2], [1, 1]])
  })

  it('looks up what the study says about it, and never more than that', () => {
    expect(metBy(practice, 2, 2, 0.7)).toBe(0.3)
    expect(metBy(practice, 2, 2, 0.99)).toBe(0.3)
    expect(metBy(practice, 2, 2, 0.4)).toBeUndefined()
    expect(metBy(practice, 2, 5, 1)).toBeUndefined()
    expect(metBy(practice, 6, 2, 1)).toBeUndefined()
    expect(passFor(practice, 2, 2)).toBe(0.6)
    expect(passFor(practice, 2, 1)).toBeUndefined()
  })
})
