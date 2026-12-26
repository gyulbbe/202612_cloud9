import { describe, expect, it } from 'vitest'
import { CutOff } from '../data/load'
import type { MapSheet } from '../data/types'
import { partIn, useDeck } from './written'

/** A square of 40 meters. A wall across it leaves a gap of six meters on the right. */
const square = {
  id: 'square',
  callouts: [
    { label: 'A Site', x: 500, y: 500 },
    { label: 'B Site', x: 3500, y: 500 },
    { label: 'C Site', x: 500, y: 3500 },
  ],
  floor: ['M0 0l4000 0 0 4000 -4000 0 0 -1900 3400 0 0 -200 -3400 0z'],
} as unknown as MapSheet
const open = (text: string) => useDeck(`~${text}`, [square])

describe('a round that somebody wrote into an address', () => {
  it('becomes a deck of one round, without team and film', () => {
    const deck = open('square.defense~viper_.b-site.toxic-screen_.a-site_80.b-site_200..snake-bite~sova_.c-site')
    expect(deck).toMatchObject({ map: 'square', side: 'defense', agents: ['viper', 'sova'], habits: [], film: [], flaws: [] })
    const [viper] = deck.rounds[0]!.seats
    expect(viper!.start).toEqual({ label: 'A Site', x: 500, y: 500 })
    expect(viper!.setUp).toEqual([{ at: undefined, what: 'toxic-screen', place: 'B Site', x: 3500, y: 500, way: undefined }])
    // Nobody knows where the team comes in on this map.
    expect(viper!.before).toEqual([
      [3500, 500, 3500, 500],
      [3500, 500, 500, 500],
    ])
    expect(viper!.orders).toMatchObject([
      { at: 8, place: 'B Site', way: [500, 500, 3500, 500] },
      { at: 20, what: 'snake-bite', place: 'B Site' },
    ])
  })

  it('leads around the walls, and says when that takes too long', () => {
    const deck = open('square.defense~viper_.a-site_80.c-site_150..snake-bite')
    expect(deck.rounds[0]!.seats[0]!.orders[0]!.way!.length).toBeGreaterThan(4)
    expect(deck.flaws).toMatchObject([{ agent: 'viper', line: 1, kind: 'TooFar', seconds: 7 }])
    expect(open('square.defense~viper_.a-site_80.b-site_150..snake-bite').flaws).toEqual([])
  })

  it('leaves out a seat with a name in it that nobody knows, and says so', () => {
    const deck = open('square.attack~viper_.d-site~sova_.c-site')
    expect(deck.agents).toEqual(['sova'])
    expect(deck.flaws).toMatchObject([{ agent: 'viper', line: 0, kind: 'NoSuchPlace', name: 'd-site' }])
  })

  it('has an address for each seat', () => {
    const text = 'square.defense~viper_.a-site~sova_.c-site'
    expect(open(text).only!('sova')).toBe('~square.defense~sova_.c-site')
    expect(partIn(text, 'sova')).toBe('~square.defense~sova_.c-site')
    expect(partIn(text, 'omen')).toBeUndefined()
    expect(partIn(undefined, 'sova')).toBeUndefined()
  })

  it('knows KAY/O, whose name does not fit into an address', () => {
    const deck = open('square.attack~viper_.a-site~kay-o_.c-site_80..zero-point')
    expect(deck.agents).toEqual(['viper', 'kay/o'])
    expect(deck.only!('kay/o')).toBe('~square.attack~kay-o_.c-site_80..zero-point')
  })

  it('is nothing at all when a part of the address is missing', () => {
    for (const cut of ['', 'square', 'square.defense', 'square.defense~viper_7', 'nowhere.defense~viper_.a-site']) expect(() => open(cut)).toThrow(CutOff)
  })
})
