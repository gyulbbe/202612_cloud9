import { describe, expect, it } from 'vitest'
import { deckHref, href, parse, seatHref, writeHref } from './view'

describe('links to a moment', () => {
  const view = { page: 'brief', match: '2843069', team: '97', map: 'haven', side: 'defense', mode: 'again', round: 5 } as const

  it('come back as the same view', () => {
    expect(parse(href(view))).toEqual(view)
    expect(parse(href({ ...view, mode: 'did', round: 0 }))).toEqual({ ...view, mode: 'did', round: 0 })
  })

  it('may leave the map to us', () => {
    expect(href({ ...view, map: undefined, side: undefined, round: 0 })).toBe('#/brief/2843069/97')
    expect(parse('#/brief/2843069/97')).toMatchObject({ map: undefined, side: undefined, round: 0 })
  })

  it('survive a team whose id needs escaping', () => {
    expect(parse(href({ ...view, team: ':3/x' }))).toMatchObject({ team: ':3/x' })
  })

  it('do not trust what they cannot read', () => {
    expect(parse('')).toEqual({ page: 'solo' })
    expect(parse('#/elsewhere/1')).toEqual({ page: 'solo' })
    expect(parse('#/brief')).toEqual({ page: 'brief' })
    expect(parse('#/brief/1/2/haven/sideways')).toMatchObject({ map: 'haven', side: undefined })
    expect(parse('#/proof')).toEqual({ page: 'proof' })
  })

  it('lead to a rehearsal, to a seat in it, and back to it afterward', () => {
    expect(parse(deckHref('rehearse', '1-97-haven-defense'))).toEqual({ page: 'rehearse', deck: '1-97-haven-defense' })
    expect(parse(deckHref('look', '1-97-haven-defense'))).toEqual({ page: 'look', deck: '1-97-haven-defense' })
    expect(parse(seatHref('1-97-haven-defense', 'kay/o'))).toEqual({ page: 'seat', deck: '1-97-haven-defense', agent: 'kay/o' })
    expect(parse(seatHref('1-97-haven-defense', 'viper', { round: 4 }))).toMatchObject({ agent: 'viper', round: 4 })
    expect(parse(seatHref('~haven.defense~viper_.c-link', 'viper', { then: '1-97-haven-defense' }))).toMatchObject({ deck: '~haven.defense~viper_.c-link', then: '1-97-haven-defense' })
    for (const odd of ['0', '-2', 'x', '']) expect(parse(`#/seat/1/viper?round=${odd}`)).toMatchObject({ round: undefined })
    for (const cut of ['#/rehearse', '#/look/', '#/seat']) expect(parse(cut)).toEqual({ page: 'solo' })
  })

  it('lead to a round that somebody writes, whole or not begun', () => {
    expect(parse(writeHref())).toEqual({ page: 'write', deck: '', agent: undefined })
    expect(parse(writeHref('lotus.attack'))).toMatchObject({ page: 'write', deck: 'lotus.attack' })
    expect(parse(writeHref('~haven.defense~kay-o_.c-link', 'kay/o'))).toEqual({ page: 'write', deck: '~haven.defense~kay-o_.c-link', agent: 'kay/o' })
  })

  it('open the first brief when somebody has cut them', () => {
    expect(parse('#/brief/%E0%A4%A/97/haven/defense')).toEqual({ page: 'brief' })
    expect(parse('#/%E0%A4%A')).toEqual({ page: 'solo' })
  })
})
