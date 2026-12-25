import { describe, expect, it, vi } from 'vitest'

vi.stubGlobal('window', { addEventListener: () => {}, location: { hash: '' } })
const { href, parse } = await import('./view')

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

  it('open the first brief when somebody has cut them', () => {
    expect(parse('#/brief/%E0%A4%A/97/haven/defense')).toEqual({ page: 'brief' })
    expect(parse('#/%E0%A4%A')).toEqual({ page: 'solo' })
  })
})
