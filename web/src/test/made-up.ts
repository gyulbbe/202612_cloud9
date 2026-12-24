import type { Brief, Fixture, MapBrief, Reel, Spot } from '../data/types'

// A made-up opponent. The licensed match data never enters the repository.

export const spot = (over: Partial<Spot> = {}): Spot => ({
  family: 'defense-setup',
  player: 'p1',
  agent: 'viper',
  what: 'toxic-screen',
  place: 'B Site',
  x: 1000,
  y: 2000,
  p: 0.8,
  league: 0.1,
  certainty: 9,
  rounds: 40,
  matches: 4,
  film: 0.9,
  fades: 60,
  kind: 'own',
  verdict: 'LOCK',
  tape: [],
  ...over,
})

export const map = (over: Partial<MapBrief> = {}): MapBrief => ({
  map: 'haven',
  played: 4,
  lineup: [
    {
      family: 'agent',
      player: 'p1',
      options: [
        { label: 'viper', p: 0.7, league: 0.2, film: 1 },
        { label: 'cypher', p: 0.1, league: 0.1, film: 0 },
      ],
      certainty: 5,
      rounds: 4,
      matches: 4,
      tape: [],
    },
  ],
  attack: { spots: [], choices: [] },
  defense: { spots: [spot()], choices: [] },
  prices: [],
  ...over,
})

export const brief = (over: Partial<Brief> = {}): Brief => ({
  team: '97',
  players: [{ id: 'p1', name: 'skuba' }],
  film: [],
  maps: [map()],
  pistols: [],
  operators: [],
  ...over,
})

export const fixture: Fixture = {
  match: { id: '1', date: '2025-08-29', event: 'Cup', teams: ['79', '97'], maps: ['haven'] },
  briefs: [],
  games: [
    {
      map: 'haven',
      score: [2, 1],
      rounds: [
        { number: 1, attackers: 0, winner: 0, money: [0, 0] },
        { number: 2, attackers: 0, winner: 1, money: [3, 1] },
        { number: 13, attackers: 1, winner: 0, money: [0, 0] },
      ],
    },
  ],
}

/** Two matches, one before and one after the evening of the brief. */
export const reel: Reel = {
  team: '97',
  map: 'haven',
  matches: [
    { id: 'a', date: '2025-08-01', event: 'Cup', teams: [], maps: [] },
    { id: 'b', date: '2025-09-01', event: 'Cup', teams: [], maps: [] },
  ],
  patches: ['11.0', '11.4'],
  players: [
    { id: 'p1', name: 'skuba' },
    { id: 'p2', name: 'mada' },
  ],
  agents: [['viper', 'omen'], ['cypher']],
  rounds: [
    [12, 9],
    [11, 12],
  ],
  seconds: [
    [1000, 800],
    [900, 1000],
  ],
  names: ['toxic-screen', 'cloudburst'],
  casts: {
    match: [0, 0, 1, 0],
    side: [1, 1, 1, 0],
    player: [0, 1, 0, 0],
    what: [0, 1, 0, 0],
    band: [0, 2, 0, 0],
    x: [10, 50, 10, 10],
    y: [20, 50, 20, 20],
    n: [3, 1, 5, 2],
  },
  kills: { match: [], side: [], player: [], what: [], band: [], x: [], y: [], n: [] },
  operator: { match: [], side: [], player: [], what: [], band: [], x: [], y: [], n: [] },
}
