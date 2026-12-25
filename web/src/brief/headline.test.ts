import { describe, expect, it } from 'vitest'
import type { Spot } from '../data/types'
import { en } from '../language/en'
import { brief, map, spot } from '../test/made-up'
import { borrowed, briefTitle, condition, filmTitle, watchFirst } from './headline'
import { habitsOf, isSure } from './model'

const habits = (...spots: Partial<Spot>[]) => {
  const m = map({ defense: { spots: spots.map((s, x) => spot({ x, ...s })), choices: [] } })
  return habitsOf(brief({ maps: [m] }), m, 'defense')
}
/** The evening before: nobody knows yet who plays what. */
const title = (own: ReturnType<typeof habits>, over: Partial<Parameters<typeof briefTitle>[1]> = {}) =>
  briefTitle(en, { own, sure: own.filter(isSure), doubt: own.filter(isSure), team: 'NRG', ours: false, seen: true, side: 'defense', map: 'haven', ...over })
const before = (own: ReturnType<typeof habits>) => condition(en, own.filter(isSure), own.filter(isSure))

describe('the headline', () => {
  it('counts what we expect in most rounds', () => {
    expect(title(habits({ p: 0.8 }, { p: 0.6 }, { p: 0.4 }))).toBe('2 things NRG will do again defending on Haven')
    expect(title(habits({ p: 0.4 }))).toBe('1 thing worth a look: NRG defending on Haven')
    expect(title(habits({}), { ours: true, team: 'Cloud9', side: 'attack' })).toBe('1 thing Cloud9 gives away attacking on Haven')
  })

  it('does not promise what hangs on an agent they will rather not pick', () => {
    const unlikely = habits({ pick: 0.27 })
    expect(title(unlikely)).toBe('1 thing to expect from NRG defending on Haven, if skuba picks Viper')
    expect(before(unlikely)).toBe('skuba picks Viper 27% of the time.')
  })

  it('is followed by what it hangs on, when there is doubt', () => {
    expect(before(habits({ pick: 0.6 }, { pick: 0.7, agent: 'omen', what: 'dark-cover' }))).toBe('If skuba picks Viper (60%) and skuba Omen (70%).')
    expect(before(habits({ pick: 0.95 }))).toBeUndefined()
    expect(before(habits({ p: 0.4, pick: 0.6 }))).toBeUndefined()
  })

  it('takes the agent for granted once they have picked it', () => {
    const picked = habits({ pick: 0.27 })
    expect(title(picked, { doubt: [] })).toBe('1 thing NRG will do again defending on Haven')
    expect(condition(en, picked, [])).toBeUndefined()
  })

  it('goes by the number on the screen, which moves with the match and the kind of round', () => {
    const own = habits({ p: 0.8 }, { p: 0.6 })
    expect(title(own, { sure: own.slice(1), money: 1 })).toBe('1 thing NRG will do again defending on Haven on ecos')
    expect(title(own, { sure: [], money: 0 })).toBe('2 things worth a look: NRG defending on Haven in pistol rounds')
    expect(title([], { off: 2 })).toBe('NRG brought other agents: the habits do not apply defending on Haven')
  })

  it('says so when there is nothing', () => {
    expect(title([])).toBe('Nothing sets NRG apart defending on Haven')
    expect(title([], { seen: false })).toBe('No film of NRG defending on Haven')
  })

  it('counts film of the team, or of the player in the filter', () => {
    expect(filmTitle(en, 'utility', 903, 'NRG', 'defense', 'haven')).toBe('903 things NRG did defending on Haven')
    expect(filmTitle(en, 'kills', 1, 's0m', 'attack', 'haven')).toBe('Where s0m got 1 kill attacking on Haven')
  })

  it('does not count film that has not arrived', () => {
    expect(filmTitle(en, 'utility', undefined, 'NRG', 'defense', 'haven')).toBe('What NRG did defending on Haven')
  })
})

it('says how much of the film to start with', () => {
  const all = { rounds: 65, seconds: 5400 }
  expect(watchFirst(en, { rounds: 6, seconds: 500 }, all, false)).toBe('Watch 6 of their 65 rounds first: 8 of 90 minutes.')
  expect(watchFirst(en, { rounds: 6, seconds: 500 }, all, true)).toBe('They will watch 6 of our 65 rounds first: 8 of 90 minutes.')
  expect(watchFirst(en, { rounds: 1, seconds: 20 }, undefined, false)).toBe('Watch 1 round first: 1 minute.')
})

it('names the teams that film of the players comes from', () => {
  const tape = (...teams: (string | undefined)[]) => teams.map((team, match) => ({ match, rounds: '1', team }))
  const names = { k: 'KRÜ Esports', g: 'Ghost Gaming' }
  const film = borrowed(habits({ tape: tape('k', 'k') }, { tape: tape('k', undefined, 'g') }), names)
  expect(film).toEqual([['skuba', ['KRÜ Esports', 'Ghost Gaming']]])
  expect(en.brief.otherFilm(film!)).toBe('This is film of skuba with KRÜ Esports and Ghost Gaming.')
  expect(borrowed(habits({ tape: tape(undefined) }), names)).toBeUndefined()
})
