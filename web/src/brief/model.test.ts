import { describe, expect, it } from 'vitest'
import { brief, fixture, map, spot } from '../test/made-up'
import { grade, habitsOf, leadsTo, mapOf, roundsOf } from './model'

const habits = (...spots: ReturnType<typeof spot>[]) => {
  const m = map({ defense: { spots, choices: [] } })
  return habitsOf(brief({ maps: [m] }), m, 'defense')
}

describe('what goes on the brief', () => {
  it('numbers only what sets the team apart', () => {
    const list = habits(spot({ p: 0.9, league: 0.88, x: 1 }), spot({ p: 0.8, x: 2 }), spot({ p: 0.4, x: 3 }))
    expect(list.map((h) => [h.kind, h.number])).toEqual([
      ['standard', 0],
      ['theirs', 1],
      ['theirs', 2],
    ])
  })

  it('leaves out agents they will hardly pick, unless they did', () => {
    expect(habits(spot({ agent: 'cypher' }))).toHaveLength(0)
    expect(habits(spot({ agent: 'cypher', actual: '10' }))).toHaveLength(1)
  })

  it('warns about film only when the forecast really disagrees', () => {
    expect(habits(spot({ verdict: 'TRAP', p: 0.25, film: 0.6 }))[0]!.kind).toBe('trap')
    expect(habits(spot({ verdict: 'TRAP', p: 0.55, film: 0.6 }))[0]!.kind).toBe('standard')
  })

  it('uses the words coaches use', () => {
    expect(habits(spot())[0]).toMatchObject({ who: 'skuba', what: 'Viper wall' })
    expect(habits(spot({ family: 'plant-spot', what: 'C' }))[0]!.what).toBe('plants on C')
  })
})

it('opens the map with most to say about them, unless the address names one', () => {
  const quiet = map({ map: 'abyss', defense: { spots: [], choices: [] } })
  const team = brief({ maps: [quiet, map()] })
  expect(mapOf(team, '', 'defense').map).toBe('haven')
  expect(mapOf(team, 'abyss', 'defense').map).toBe('abyss')
  expect(mapOf(team, 'atlantis', 'attack').map).toBe('abyss')
})

describe('how it is graded', () => {
  it('compares what was promised with what happened, up to the round we are in', () => {
    const list = habits(spot({ p: 0.75, actual: '1101' }), spot({ p: 0.5, x: 5, actual: '0--1' }))
    expect(grade(list, 2)).toEqual({ expected: 0.75 * 2 + 0.5, seen: 2, count: 2 })
    expect(grade(list, Infinity)).toEqual({ expected: 0.75 * 4 + 0.5 * 2, seen: 4, count: 2 })
  })

  it('never takes credit for a warning', () => {
    expect(grade(habits(spot({ verdict: 'TRAP', p: 0.2, film: 0.8, actual: '0000' })), 4).count).toBe(0)
    expect(grade(habits(spot({ verdict: 'TRAP', p: 0.28, film: 0.3, actual: '1111' })), 4).count).toBe(0)
  })
})

it('names the site a habit gives away only when it moves the odds', () => {
  const tell = (sites: number[]) => ({ sites, base: [0.4, 0.2, 0.4], rounds: 90, bits: 0.1 })
  expect(leadsTo(tell([0.3, 0.45, 0.25]))).toEqual({ site: 'B', chance: 0.45, usual: 0.2 })
  expect(leadsTo(tell([0.45, 0.2, 0.35]))).toBeUndefined()
  expect(leadsTo(undefined)).toBeUndefined()
})

it('finds the rounds in which the scouted team played a side', () => {
  expect(roundsOf(fixture, brief(), 'haven', 'defense').map((r) => [r.number, r.won])).toEqual([
    [1, false],
    [2, true],
  ])
  expect(roundsOf(fixture, brief(), 'haven', 'attack').map((r) => r.number)).toEqual([13])
  expect(roundsOf(undefined, brief(), 'haven', 'attack')).toEqual([])
})
