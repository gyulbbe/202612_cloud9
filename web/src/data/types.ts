// Mirrors pipeline/src/main/kotlin/dejavu/export/*.kt

export type Side = 'attack' | 'defense'
export type Verdict = 'LOCK' | 'LIKELY' | 'LEAN' | 'NOISE' | 'TRAP'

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
  expected: number
  actual: number
}

export interface Index {
  home: string[]
  teams: Team[]
  /** Everybody who shows up in somebody's film. */
  names: Record<string, string>
  fixtures: MatchRef[]
  scores: Score[]
  words: WordRecord[]
  /** What counting film calls "70 to 80%", and how often that happened in the next match. */
  filmSays: Bin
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
  what: string
  place: string
  x: number
  y: number
  /** Which way they face, in degrees clockwise from the right of the map, when it is always the same way. */
  aim?: number
  p: number
  league: number
  certainty: number
  rounds: number
  matches: number
  film: number
  verdict: Verdict
  tape: Tape[]
  actual?: string
  tell?: Tell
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
  side?: Side
  options: Option[]
  certainty: number
  rounds: number
  matches: number
  tape: Tape[]
  actual?: string
}

export interface Price {
  agent: string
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
  verdict: Verdict
  habits: number
  rounds: number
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
  filmSays: Bin
  grades: Grade[]
  asked: number
  answers: AnswerRecord[]
  tellSkill: number
  trial: { gain: number; low: number; high: number; rounds: number }
}
