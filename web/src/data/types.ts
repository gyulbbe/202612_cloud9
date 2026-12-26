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
  /** The names of the rehearsals that come with this data. */
  rehearsals: string[]
  /** Made-up rounds to warm up with, as they go into an address, by the side of a map: "haven-defense". */
  warmUps: Record<string, string>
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
  /** The name of the rounds to rehearse. Missing when there is too little film to pick them from. */
  rehearsal?: string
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

/** What a stand-in is told to do: with [what] it is an ability to use, with a [way] it is a walk. */
export interface Order {
  /** Seconds into the round. Missing for what they put down before it. */
  at?: number
  what?: string
  place: string
  x: number
  y: number
  /** Where the player looked, in degrees clockwise from the right of the map, when it matters for this ability. */
  facing?: number
  /** For a few steps within one callout: the next callout on that side. */
  towards?: string
  /** x and y of every corner, one after the other. */
  way?: number[]
}

/** One stand-in's part in a round. */
export interface Seat {
  agent: string
  /** Who really played it. */
  player: string
  start: Place
  setUp: Order[]
  /** x and y of every corner of the ways before the round: to each thing to set up, and then to the start. */
  before?: number[][]
  orders: Order[]
  /** How many abilities of the player nobody could have been told in time. */
  leftOut: number
}

export interface RehearsedRound {
  /** Its place in the film of the rehearsal. */
  match: number
  number: number
  won: boolean
  /** Which habits of the rehearsal it shows. */
  habits: number[]
  /** In the order of the agents. */
  seats: Seat[]
}

export interface RehearsedHabit {
  player: string
  agent: string
  what: string
  place: string
  x: number
  y: number
  p: number
  league: number
}

/** Rounds of one team on one side of a map, for five people who play it the evening before. */
export interface Rehearsal {
  /** What it prepares for. Missing when that has not been played. */
  match?: MatchRef
  team: string
  name: string
  map: string
  side: Side
  /** Five seats, the one with most to do first. */
  agents: string[]
  habits: RehearsedHabit[]
  film: { match: MatchRef; against: string }[]
  /** How many rounds there were to pick from. */
  from: number
  /** Share of everything they used in those that comes up in one of the picked rounds. */
  covers?: number
  rounds: RehearsedRound[]
}

/** Where somebody really was. */
export interface Path {
  agent: string
  player: string
  /** x and y at every half second, one after the other. */
  xy: number[]
}

/** The first page: one round to play alone, and what the same team did in the match after that evening. */
export interface Solo {
  rehearsal: Rehearsal
  /** In the order of the agents. */
  team: Path[]
  opponents: Path[]
  /** The habit that a visitor is asked about, by its place in the rehearsal. */
  habit: number
  /** One character for each round of the match: 1 when it came from the usual place. */
  seen: string
  answers: (Place | null)[]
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

/** Share of what a team used in the match that somebody had met the evening before, and half the width of its 95% interval. */
export interface Share {
  met: number
  within: number
}

/** What a rehearsal shows with this many stand-ins, for each share of orders in [Practice.done]. */
export interface StandIns {
  partners: number
  met: number[]
  /** The smallest share of orders that shows more than even the best rounds of a similar team. Missing when none does. */
  pass?: number
}

export interface PracticeSize {
  rounds: number
  any: Share
  similar: Share
  best: Share
  overSimilar: Share
  overBest: Share
  standIns: StandIns[]
}

export interface Practice {
  matches: number
  sides: number
  uses: number
  /** Share of it that is in the rounds that a rehearsal is picked from. */
  film: number
  /** What becomes of the rounds when people do exactly what they are told. */
  listeners: { seats: number; metersOff: number; walks: number; asked: number; problems: number; pauses: number }
  done: number[]
  sizes: PracticeSize[]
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
  practice: Practice
}
