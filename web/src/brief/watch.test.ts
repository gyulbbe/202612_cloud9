import { describe, expect, it } from 'vitest'
import type { MatchRef, Spot, Tape } from '../data/types'
import { brief, map, spot } from '../test/made-up'
import { habitsOf } from './model'
import { watchList } from './watch'

const match = (id: string, date: string): MatchRef => ({ id, date, event: 'Cup', teams: ['97', '79'], maps: ['haven'] })
const film = [match('new', '2025-08-15'), match('old', '2025-07-26')]
const tape = (rounds: string, attack: string, over: Partial<Tape> = {}): Tape => ({ match: 0, from: 1, rounds, attack, ...over })

const list = (...spots: Partial<Spot>[]) => {
  const m = map({ defense: { spots: spots.map((s, i) => spot({ ...s, x: i })), choices: [] } })
  return watchList(habitsOf(brief({ maps: [m] }), m, 'defense'), film, '2025-08-29').clips
}
const rounds = (clips: ReturnType<typeof list>) => clips.map((c) => [c.match.id, c.round, c.habits.map((h) => h.number)])

describe('what to watch first', () => {
  it('is a round they lost with a habit on the map', () => {
    // Capital letters: the attackers won. In the third round the habit was not there.
    expect(rounds(list({ tape: [tape('1101', 'aBCX')] }))).toEqual([
      ['new', 2, [1]],
      ['new', 4, [1]],
    ])
  })

  it('is the other way around when they attack', () => {
    expect(rounds(list({ family: 'attack-setup', tape: [tape('11', 'aB', { from: 13 })] }))).toEqual([['new', 13, [1]]])
  })

  it('says where the attack got onto a site, when, and how long the round was', () => {
    const clips = list({ tape: [tape('111', 'AXC', { hit: [41, null, 63], seconds: [80, 95, 120], team: '5' })] })
    expect(clips.map((c) => [c.end, c.hit, c.seconds, c.team])).toEqual([
      ['A', 41, 80, '5'],
      ['X', undefined, 95, '5'],
      ['C', 63, 120, '5'],
    ])
  })

  it('shows as much as possible in a few rounds', () => {
    const lost = 'A'.repeat(8)
    // The second habit is less likely, but it has not been shown yet.
    const clips = rounds(list({ p: 0.8, tape: [tape('11111111', lost)] }, { p: 0.5, tape: [tape('00000001', lost), tape('1', 'B', { match: 1 })] }))
    expect(clips).toHaveLength(6)
    expect(clips).toContainEqual(['new', 8, [1, 2]])
    expect(clips.at(-1)).toEqual(['old', 1, [2]])
  })

  it('takes the newer of two rounds that show the same', () => {
    const clips = rounds(list({ tape: [tape('1111', 'AAAA', { match: 1 }), tape('1111', 'AAAA')] }))
    expect(clips.map(([id]) => id)).toEqual(['new', 'new', 'new', 'new', 'old', 'old'])
  })

  it('goes to old film last, the sooner the faster a habit fades', () => {
    const lost = 'A'.repeat(8)
    const old = (fades: number) => {
      const clips = rounds(list({ fades, tape: [tape('11111111', lost)] }, { fades, tape: [tape('11111111', lost, { match: 1 })] }))
      return clips.filter(([id]) => id === 'old').length
    }
    expect([old(60), old(5)]).toEqual([3, 0])
  })

  it('is nothing when they won them all', () => expect(list({ tape: [tape('111', 'abx')] })).toEqual([]))
})
