import { describe, expect, it } from 'vitest'
import { brief, fixture, map, spot } from '../test/made-up'
import type { Choice } from '../data/types'
import { fateOf, grade, habitsOf, hangsOn, isSure, leadsTo, lineupOf, roundsOf, sheetsOf, stageOf, whereOf } from './model'
import { costsOf, setupsOf, worstOf } from './setups'

const habits = (...spots: ReturnType<typeof spot>[]) => {
  const m = map({ defense: { spots, choices: [] } })
  return habitsOf(brief({ maps: [m] }), m, 'defense')
}

describe('what goes on the brief', () => {
  it('numbers only what sets the team apart', () => {
    const list = habits(spot({ kind: 'standard', p: 0.9, x: 1 }), spot({ p: 0.8, x: 2 }), spot({ kind: 'trap', p: 0.45, x: 3 }), spot({ p: 0.4, x: 4 }))
    expect(list.map((h) => [h.kind, h.number])).toEqual([
      ['standard', 0],
      ['own', 1],
      ['trap', 0],
      ['own', 2],
    ])
    expect(list.map(isSure)).toEqual([true, true, false, false])
  })

  it('uses the words coaches use', () => {
    expect(habits(spot())[0]).toMatchObject({ who: 'skuba', what: 'Viper wall' })
    const planted = (place: string) => {
      const habit = habits(spot({ family: 'plant-spot', kind: 'plant', what: 'C', place }))[0]!
      return `${habit.what} ${whereOf(habit)}`.trim()
    }
    expect(planted('C Site')).toBe('plants on C')
    expect(planted('C Site near C Window')).toBe('plants on C near C Window')
    expect(planted('C Long')).toBe('plants on C near C Long')
  })
})

describe('what the brief opens with', () => {
  const quiet = map({ map: 'abyss', defense: { spots: [spot({ kind: 'trap' })], choices: [] } })
  const loud = map({ map: 'lotus', defense: { spots: [spot()], choices: [] }, attack: { spots: [spot({ x: 1 }), spot({ x: 2 })], choices: [] } })
  const team = brief({ maps: [quiet, map(), loud] })
  const opens = (m?: string, side?: 'attack' | 'defense') => {
    const stage = stageOf(team, m, side)
    return [stage.map.map, stage.side]
  }

  it('is the map and side with most to say about them', () => expect(opens()).toEqual(['lotus', 'attack']))
  it('is what the address names', () => {
    expect(opens('abyss')).toEqual(['abyss', 'defense'])
    expect(opens('lotus', 'defense')).toEqual(['lotus', 'defense'])
    expect(opens(undefined, 'defense')).toEqual(['haven', 'defense'])
  })
  it('does not trust a map that was not played', () => expect(opens('sunset')).toEqual(['lotus', 'attack']))
})

it('chooses numbered sheets in map order, with defense first on a tie', () => {
  const side = (...spots: ReturnType<typeof spot>[]) => ({ spots, choices: [] })
  const maps = [
    map({ map: 'lotus', defense: side(spot(), spot({ x: 2 })), attack: side(spot({ x: 3 })) }),
    map({ map: 'ascent', defense: side(spot()), attack: side(spot({ x: 4 })) }),
    map({ map: 'abyss', defense: side(), attack: side(spot()) }),
    map({ map: 'icebox', defense: side(), attack: side() }),
  ]

  expect(sheetsOf(brief({ maps })).map(({ map, side }) => [map.map, side])).toEqual([
    ['lotus', 'defense'],
    ['lotus', 'attack'],
    ['ascent', 'defense'],
    ['ascent', 'attack'],
    ['abyss', 'attack'],
  ])
  expect(sheetsOf(brief({ maps: [map({ defense: side(), attack: side() })] }))).toEqual([])
})

describe('how it is graded', () => {
  it('compares what was promised with what happened, up to the round we are in', () => {
    const list = habits(spot({ p: 0.75, actual: '1101' }), spot({ p: 0.5, x: 5, actual: '0--1' }))
    expect(grade(list, 2)).toEqual({ expected: 0.75 * 2 + 0.5, seen: 2, count: 2 })
    expect(grade(list, Infinity)).toEqual({ expected: 0.75 * 4 + 0.5 * 2, seen: 4, count: 2 })
  })

  it('counts numbered habits that got their chance, and nothing else', () => {
    expect(grade(habits(spot({ kind: 'trap', actual: '0000' }), spot({ kind: 'standard', actual: '1111' }), spot({ kind: 'plant', actual: '1' })), 4).count).toBe(0)
    expect(grade(habits(spot({ actual: undefined })), 4)).toEqual({ expected: 0, seen: 0, count: 0 })
  })
})

describe('who plays what', () => {
  const lineup = (...chances: [string, number][]) =>
    map({ lineup: [{ family: 'agent', player: 'p1', options: chances.map(([label, p]) => ({ label, p, league: 0.1, film: 0 })), certainty: 5, rounds: 4, matches: 4, tape: [] }] })
  const agent = (m: ReturnType<typeof map>) => lineupOf(brief({ maps: [m] }), m, 'defense')[0]!

  it('names an agent only when it is more than a guess', () => {
    expect(agent(lineup(['viper', 0.6]))).toMatchObject({ agent: 'viper', known: true })
    expect(agent(lineup(['omen', 0.17], ['sova', 0.15])).known).toBe(false)
    expect(agent(map({ lineup: [] }))).toMatchObject({ agent: undefined, known: false })
  })
})

describe('where a sentinel sets up', () => {
  const setup = (over: Partial<Choice> = {}): Choice => ({
    family: 'setup-site', player: 'p1', agent: 'cypher', pick: 0.5, certainty: 8, rounds: 30, matches: 3, tape: [],
    options: [{ label: 'A', p: 0.8, league: 0.4, film: 0.9 }, { label: 'B', p: 0.2, league: 0.3, film: 0.1 }], ...over,
  })
  const price = { subject: 'cypher', gain: -0.16, low: -0.21, high: -0.11, rounds: 900, into: 0.5, away: 0.66, proven: true }
  const played = (choice: Choice, rounds: number) => {
    const m = map({ defense: { spots: [], choices: [choice] }, prices: [price] })
    return setupsOf(brief({ maps: [m] }), m, rounds, (c) => (rounds ? c.actual !== undefined : undefined))
  }

  it('is what it costs if they bring the agent', () => {
    expect(played(setup(), 0)[0]!.pick).toBe(0.5)
    expect(costsOf(played(setup(), 0))![0]).toBeCloseTo(0.8 * -0.16, 12)
  })

  it('listens more to the player who is likelier to bring it', () => {
    const [likely] = played(setup({ pick: 0.6 }), 0)
    const [other] = played(setup({ pick: 0.2, options: setup().options.toReversed() }), 0)
    expect(costsOf([likely!, other!])![0]).toBeCloseTo((0.75 * 0.8 + 0.25 * 0.2) * -0.16, 12)
  })

  it('knows the agents once the match is on, and not a round earlier', () => {
    expect(played(setup({ actual: undefined }), 0)).toHaveLength(1)
    expect(played(setup({ actual: undefined }), 1)).toHaveLength(0)
    expect(costsOf(played(setup({ actual: '00' }), 1))![0]).toBeCloseTo(((8 * 0.8 + 1) / 9) * -0.16, 12)
  })

  it('puts no price on what could not be proven, in the league or on this map', () => {
    const costs = (over: Partial<typeof price>) => {
      const m = map({ defense: { spots: [], choices: [setup()] }, prices: [{ ...price, ...over }] })
      return costsOf(setupsOf(brief({ maps: [m] }), m, 0, () => undefined))
    }
    expect(costs({ proven: false })).toBeUndefined()
    expect(costs({ gain: -0.06, low: -0.14, high: 0.03 })).toBeUndefined()
  })

  it('names the worst site to hit early, unless it hardly matters', () => {
    expect(worstOf([-0.02, -0.09, -0.05])).toEqual({ site: 1, cost: -0.09 })
    expect(worstOf([-0.02, -0.01, 0])).toBeUndefined()
    expect(worstOf([])).toBeUndefined()
  })
})

describe('how a habit fared', () => {
  const sites = ['A', 'B', 'C']
  // Lower case: the attack lost. The question did not come up in the third round, and in the last one the habit was missing.
  const tape = [
    { match: 0, rounds: '11-10', from: 13, attack: 'aA-xC' },
    { match: 1, rounds: '111', attack: 'cXc' },
  ]

  it('counts the rounds with it, and says where the attack went', () => {
    expect(fateOf(spot({ tape }), sites)).toEqual({
      rounds: 6,
      lost: 2,
      parts: [{ site: 'A', rounds: 2, lost: 1 }, { site: 'C', rounds: 2, lost: 0 }, { site: undefined, rounds: 2, lost: 1 }],
    })
  })

  it('is read from the other side for an attacker’s habit', () => {
    expect(fateOf(spot({ family: 'attack-setup', tape }), sites)).toMatchObject({ rounds: 6, lost: 4, parts: [{ site: 'A', lost: 1 }, { site: 'C', lost: 2 }, { lost: 1 }] })
  })

  it('knows nothing where nothing is on tape', () => {
    expect(fateOf(spot(), sites)).toEqual({ rounds: 0, lost: 0, parts: [] })
    expect(fateOf(spot({ tape: [{ match: 0, rounds: '11' }] }), sites).rounds).toBe(0)
  })
})

it('names every agent the headline hangs on once, unless it is as good as certain', () => {
  const list = habits(spot({ pick: 0.6 }), spot({ pick: 0.6, what: 'poison-cloud' }), spot({ pick: 0.7, agent: 'omen', what: 'dark-cover' }), spot({ pick: 0.95, agent: 'sova', what: 'recon-bolt' }))
  expect(hangsOn(list)).toEqual([
    { player: 'p1', who: 'skuba', agent: 'viper', pick: 0.6 },
    { player: 'p1', who: 'skuba', agent: 'omen', pick: 0.7 },
  ])
})

it('names the site a habit gives away only when it moves the odds', () => {
  const tell = (sites: number[]) => ({ sites, base: [0.4, 0.2, 0.4], rounds: 90, bits: 0.1 })
  expect(leadsTo(tell([0.3, 0.45, 0.25]))).toEqual({ site: 'B', chance: 0.45, usual: 0.2 })
  expect(leadsTo(tell([0.45, 0.2, 0.35]))).toBeUndefined()
  expect(leadsTo(undefined)).toBeUndefined()
})

it('finds the rounds in which the scouted team played a side', () => {
  // The scouted team is the second one, so its money is the second number.
  expect(roundsOf(fixture, brief(), 'haven', 'defense').map((r) => [r.number, r.won, r.money])).toEqual([
    [1, false, 0],
    [2, true, 1],
  ])
  expect(roundsOf(fixture, brief(), 'haven', 'attack').map((r) => r.number)).toEqual([13])
  expect(roundsOf(undefined, brief(), 'haven', 'attack')).toEqual([])
})
