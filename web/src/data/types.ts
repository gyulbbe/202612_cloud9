// Mirrors pipeline/src/main/kotlin/dejavu/export/*.kt

export type Side = 'attack' | 'defense'
export type Verdict = 'LOCK' | 'LIKELY' | 'LEAN' | 'NOISE'
/** The part of the brief a spot belongs to: their own habit, a plant, something everybody does, or a pattern that will not hold. */
export type Kind = 'own' | 'plant' | 'standard' | 'trap'

export interface MatchRef {
  id: string
  date: string
  event: string
  teams: string[]
  maps: string[]
}

export interface Team {
  id: string
  name: string
  matches: number
  maps: string[]
  last: string
}

/** What one brief promised for a match that has been played, over all maps and both sides, and what happened. */
export interface Score {
  match: string
  team: string
  /** Earlier matches on these maps, all maps together. */
  film: number
  /** Numbered habits on the brief. Some may be on agents that were not picked in the end. */
  habits: number
  expected: number
  actual: number
}

export interface Index {
  home: string[]
  teams: Team[]
  /** Everybody who shows up in somebody's film. */
  names: Record<string, string>
  fixtures: MatchRef[]
  /** Teams whose next match we can prepare for, and how many numbered habits we have on them. Most habits first. */
  next: { team: string; habits: number }[]
  /** One for every brief of a match that has been played, including those that had nothing to say. */
  scores: Score[]
  words: WordRecord[]
  /** What counting film calls "70 to 80%", and how often that happened in the next match. */
  filmSays: Bin
  /** How warnings about a site fared: early attacks where a brief expected the setup, against early attacks elsewhere. */
  trial: Trial
}

export interface Person {
  id: string
  name: string
}

/** One earlier match: its place in the film of the brief, and one character per round. */
export interface Tape {
  match: number
  rounds: string
  /** Number of the first round, for habits that belong to a side of a map. */
  from?: number
  /** For utility: the site each round was about, "x" for none, as a capital letter when the attackers won. */
  attack?: string
  /** For numbered habits: the second at which the attack was on that site. */
  hit?: (number | null)[]
  /** For numbered habits: for how many seconds each round was played. */
  seconds?: (number | null)[]
  /** Whom the player played for, when it was another team. */
  team?: string
}

export interface Tell {
  sites: number[]
  base: number[]
  rounds: number
  bits: number
}

export interface Spot {
  family: 'defense-setup' | 'attack-setup' | 'plant-spot'
  player: string
  agent?: string
  /** Chance that they pick [agent] on this map. Everything else in here is about the rounds in which they did. */
  pick?: number
  what: string
  place: string
  x: number
  y: number
  /** Which way they face, in degrees clockwise from the right of the map, when it is always the same way. */
  aim?: number
  /** The second at which it usually happens. Negative while the barriers are up. */
  second?: number
  p: number
  league: number
  certainty: number
  rounds: number
  matches: number
  film: number
  /** Days after which film of this kind of habit counts half. */
  fades: number
  kind: Kind
  verdict: Verdict
  tape: Tape[]
  actual?: string
  tell?: Tell
  /** What money does to the odds, for each kind of round in MONEY. */
  shifts?: number[]
}

export interface Option {
  label: string
  p: number
  league: number
  film: number
}

export interface Choice {
  family: string
  player: string
  agent?: string
  pick?: number
  side?: Side
  options: Option[]
  certainty: number
  rounds: number
  matches: number
  tape: Tape[]
  actual?: string
}

export interface Price {
  /** A sentinel, or one of their abilities. */
  subject: string
  gain: number
  low: number
  high: number
  rounds: number
  into: number
  away: number
  proven: boolean
}

/** Something the average team does on this map. */
export interface Default {
  agent: string
  /** Share of recent line-ups with the agent. */
  picked: number
  what: string
  place: string
  x: number
  y: number
  rate: number
  rounds: number
}

export interface SideBrief {
  spots: Spot[]
  choices: Choice[]
  /** Only there when we have nothing to say about the team itself. */
  defaults?: Default[]
}

export interface MapBrief {
  map: string
  played: number
  lineup: Choice[]
  attack: SideBrief
  defense: SideBrief
  prices: Price[]
}

export interface Brief {
  team: string
  players: Person[]
  film: MatchRef[]
  maps: MapBrief[]
  pistols: Choice[]
  operators: Choice[]
}

export interface PlayedRound {
  number: number
  attackers: number
  winner: number
  site?: number
  hitAt?: number
  /** What each team could afford, as an index into MONEY. */
  money: number[]
}

export interface Game {
  map: string
  score: number[]
  rounds: PlayedRound[]
}

export interface Fixture {
  match: MatchRef
  briefs: Brief[]
  games: Game[]
}

export interface Place {
  label: string
  x: number
  y: number
}

export interface MapSheet {
  id: string
  name: string
  box: [number, number, number, number]
  sites: Place[]
  callouts: Place[]
  floor: string[]
  rounds: number
}

export interface Cells {
  match: number[]
  side: number[]
  player: number[]
  what: number[]
  band: number[]
  x: number[]
  y: number[]
  n: number[]
}

export interface Reel {
  team: string
  map: string
  matches: MatchRef[]
  patches: string[]
  players: Person[]
  agents: string[][]
  rounds: number[][]
  /** For how many seconds those were played, without the buy phases. */
  seconds: number[][]
  names: string[]
  casts: Cells
  kills: Cells
  operator: Cells
}

export interface Bin {
  said: number
  was: number
  rounds: number
}

export interface FamilyRecord {
  id: string
  title: string
  skill: number
  live: number
  film: number
  /** Half the width of the 95% intervals around [skill] and [film]. */
  skillWithin: number
  filmWithin: number
  rounds: number
  error: number
  bins: Bin[]
  filmBins: Bin[]
}

export interface AnswerRecord {
  subject: string
  tempo: string
  gain: number
  low: number
  high: number
  halves: (number | null)[]
  into: number
  intoRounds: number
  away: number
  awayRounds: number
  proven: boolean
  maps: Record<string, number>
}

export interface WordRecord {
  /** A verdict, or a kind for everything that has no word next to it. */
  word: string
  habits: number
  rounds: number
  film: number
  said: number
  was: number
  inRange: number
}

export interface Grade {
  match: MatchRef
  habits: number
  expected: number
  actual: number
}

export interface Trial {
  gain: number
  low: number
  high: number
  rounds: number
}

/** The price of a Cypher setup, had we drawn a line [at] another second or another number of credits. */
export interface Line extends Trial {
  at: number
}

/** The numbered habits in one kind of round. */
export interface MoneyRecord {
  money: string
  rounds: number
  /** Printed for any round. */
  said: number
  /** Said once we know what they can afford. */
  knowing: number
  was: number
}

export interface LeagueRecord {
  matches: number
  games: number
  rounds: number
  casts: number
  teams: number
  from: string
  to: string
  gradedFrom: string
  gradedMatches: number
  families: FamilyRecord[]
  words: WordRecord[]
  rest: WordRecord[]
  money: MoneyRecord[]
  /** How often a habit came back in the next round after a won and after a lost one. */
  again: { afterWin: number; wins: number; afterLoss: number; losses: number }
  filmSays: Bin
  grades: Grade[]
  asked: number
  answers: AnswerRecord[]
  /** Advice that would follow from the forecasts, priced like the answers. */
  hunches: AnswerRecord[]
  tellSkill: number
  lines: Line[]
  buys: Line[]
  /** The setup forecasts, had we called something else the same spot. */
  radii: { meters: number; defense: number; attack: number; habits: number; said: number; was: number }[]
  /** Going early where the brief of the evening before expected a Cypher setup. */
  trial: Trial
  /** The same with the forecast kept up to date during the match. */
  liveTrial: Trial
}
