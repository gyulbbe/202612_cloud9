import { Fragment, type ReactNode } from 'react'
import type { Layer } from '../brief/film'
import type { Side, Spot, Verdict } from '../data/types'
import { besideOf, capital, dayOf, HAND_PLACED, isOnTime, percent, points } from '../data/words'
import { byAbility, type Attacker, type MayPick, type Strong, type Tempo, type Won } from './parts'

/** What players and coaches call things, agent by agent. The feed only knows ability ids. */
export const KITS = {
  cypher: { trapwire: 'trip', spycam: 'cam', 'cyber-cage': 'cage' },
  killjoy: { alarmbot: 'alarmbot', turret: 'turret', nanoswarm: 'swarm' },
  chamber: { trademark: 'trap' },
  deadlock: { 'sonic-sensor': 'sensor', 'barrier-mesh': 'mesh', gravnet: 'net' },
  vyse: { shear: 'trap wall', razorvine: 'razorvine', 'arc-rose': 'arc rose' },
  viper: { 'toxic-screen': 'wall', 'poison-cloud': 'orb', 'snake-bite': 'molly' },
  omen: { 'dark-cover': 'smoke', paranoia: 'blind' },
  brimstone: { 'sky-smoke': 'smoke', incendiary: 'molly' },
  astra: { stars: 'star', 'nebula-dissipate': 'smoke', 'nova-pulse': 'pulse', 'gravity-well': 'suck' },
  clove: { ruse: 'smoke' },
  harbor: { cove: 'smoke', 'high-tide': 'wall', cascade: 'wave' },
  sova: { 'recon-bolt': 'dart', 'shock-bolt': 'shock dart', 'owl-drone': 'drone' },
  fade: { haunt: 'haunt', prowler: 'prowler', seize: 'seize' },
  skye: { trailblazer: 'dog', 'guiding-light': 'flash' },
  tejo: { 'guided-salvo': 'missiles', 'stealth-drone': 'drone', 'special-delivery': 'stun' },
  breach: { 'fault-line': 'stun', aftershock: 'aftershock', flashpoint: 'flash' },
  'kay/o': { 'zero-point': 'knife', 'flash-drive': 'flash', 'frag-ment': 'molly' },
  sage: { 'slow-orb': 'slow', 'barrier-orb': 'wall' },
  raze: { 'boom-bot': 'boombot', 'paint-shells': 'nade' },
  yoru: { blindside: 'flash' },
  jett: { cloudburst: 'smoke' },
  neon: { 'relay-bolt': 'stun', 'fast-lane': 'wall' },
  phoenix: { curveball: 'flash', blaze: 'wall', 'hot-hands': 'molly' },
  gekko: { 'mosh-pit': 'molly', wingman: 'wingman', dizzy: 'flash' },
  reyna: { leer: 'leer' },
}
const LINGO = byAbility(KITS)

const agent = (id = '') => (id === 'kay/o' ? 'KAY/O' : capital(id))
const ability = (id: string) => LINGO.get(id)?.word ?? id.replaceAll('-', ' ')
/** Three agents bring a stun, so away from its agent an ability needs a full name: "Breach stun". */
const fullAbility = (id: string) => (LINGO.has(id) ? `${agent(LINGO.get(id)!.agent)} ${ability(id)}` : capital(ability(id)))
const at = (id: string, place: string) => `${HAND_PLACED.has(id) ? 'at' : 'from'} ${place}`

const and = new Intl.ListFormat('en')
const or = new Intl.ListFormat('en', { type: 'disjunction' })
const day = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const date = (iso: string) => day.format(dayOf(iso))
const number = (n: number) => n.toLocaleString('en')
/** "1 match", "2 matches" */
const count = (n: number, one: string, many = `${one}s`) => `${number(n)} ${n === 1 ? one : many}`
const things = (n: number) => count(n, 'thing')
const matches = (n: number) => count(n, 'match', 'matches')
const rounds = (n: number) => count(n, 'round')
const habits = (n: number) => count(n, 'habit')
/** "9–11 of 12" */
const range = (low: number, high: number, of: number) => `${low === high ? low : `${low}–${high}`} of ${of}`
const whole = (p: number) => Math.abs(p * 100).toFixed(0)

const DOING: Record<Side, string> = { attack: 'attacking', defense: 'defending' }
const MONEY = ['pistol', 'eco', 'half buy', 'full buy']
const IN_ROUNDS = ['in pistol rounds', 'on ecos', 'on half buys', 'on full buys']
const WORDS: Partial<Record<Verdict, string>> = { LOCK: 'Lock', LIKELY: 'Likely', LEAN: 'Lean' }

const picks = ({ who, agent: id }: MayPick) => `${who} picks ${agent(id)}`
/** Film of the players from when they were with other teams: "adverso with KRÜ Esports". */
const elsewhere = (film: [string, string[]][]) => and.format(film.map(([who, teams]) => `${who} with ${and.format(teams)}`))

/** American English, and with it everything that another language has to be able to say. */
export const en = {
  code: 'en',
  /** What the language calls itself. */
  name: 'English',

  number,
  date,
  agent,
  ability,
  fullAbility,
  map: capital,
  weapon: capital,
  place: (label: string) => label,
  /** Where a letter stands for a site in a sentence. */
  site: (label: string) => label,
  /** "Cloud9 v NRG" */
  game: (one: string, other: string) => `${one} v ${other}`,
  /** Whom they played: "v NRG", or "KRÜ Esports v NRG" for film from another team. */
  versus: (opponent: string, other?: string) => `${other ? `${other} ` : ''}v ${opponent}`,
  /** Both as a noun and as what a team is doing. */
  side: { attack: 'attack', defense: 'defense' } as Record<Side, string>,
  doing: DOING,
  /** In the order in which the pipeline numbers what a team can afford. */
  money: MONEY,
  inRounds: IN_ROUNDS,
  verdicts: WORDS,
  chance: (p: number, league: number) => `${percent(p)}, league average ${percent(league)}`,
  seenIn: (seen: number, of: number) => `${seen} of ${of} rounds`,

  page: {
    title: 'Déjà Vu: play tomorrow’s opponent tonight',
    home: 'Déjà Vu, start page',
    loading: 'Reading the film…',
    failed: 'This page did not load',
    missing: (file: string, status?: number) => `Could not load ${file}${status ? ` (${status})` : ''}`,
    cutOff: 'The address of this round is cut off. Ask for it again.',
    back: 'Back to the first page',
    /** Wherever a visitor may arrive, because that is where the browser asks. */
    country: 'Until you choose a language yourself, this page asks country.is which country your IP address is from.',
  },

  /** What the voice in one ear says, word for word. */
  order: {
    walk: (place: string) => `Go to ${place}`,
    towards: (place: string) => `Move towards ${place}`,
    from: (place: string) => `From ${place}`,
    wait: (place: string) => `Wait at ${place}`,
    use: (id: string) => capital(ability(id)),
    /** Before the round there is no hurry, so what and where are one order. */
    put: (id: string, place: string) => `${capital(ability(id))} ${at(id, place)}`,
    count: { three: 'Three', two: 'Two', one: 'One', now: 'Now' },
    start: 'When it starts',
    free: 'Now play freely',
  },

  /** The first page: one real round, for somebody alone at a screen. */
  solo: {
    map: (map: string) => `${capital(map)} from above, at night. You are the amber dot.`,
    title: 'Play tomorrow’s opponent tonight',
    dot: 'the amber dot',
    you: (dot: ReactNode): ReactNode => <>Five friends, each with a voice in one ear, play the way that team plays. Try one of their seats: {dot} is you.</>,
    sit: 'Take the seat',
    sound: 'Turn your sound on. The words appear too.',
    soundOn: 'Sound on',
    soundOff: 'Sound off',
    why: 'Why this round?',

    before: (done: number, of: number) => `Before the round, ${done} of ${of} in place`,
    steer: (touch: boolean): string => (touch ? 'Hold a finger where you want to go' : 'Walk into the ring: arrow keys, or hold the mouse'),
    press: (touch: boolean): string => (touch ? 'Now tap the button' : 'Now press the space bar'),
    alone: (touch: boolean): string => (touch ? 'The app walks for you. Touch the map to take over.' : 'The app walks for you. Press an arrow key to take over.'),
    starts: (n: number) => `The round starts in ${n}`,
    listen: 'The round is on. Wait for the voice.',
    follow: 'Follow the line',
    stay: 'You are there. Wait for the voice.',
    onNow: (touch: boolean): string => (touch ? 'Tap the button on “now”' : 'Space bar on “now”'),
    space: 'Space',

    real: 'That round was real.',
    played: (player: string) => `You just played as ${player}`,
    /** For whoever has touched nothing. */
    watched: (player: string) => `The app just played ${player} for you`,
    yours: 'Now you',
    when: (team: string, map: string, side: Side, against: string, day: string, round: number) =>
      `${team} ${DOING[side]} on ${capital(map)} against ${against}, ${day}, round ${round}. The voice gave you every place and every second from the match.`,
    friends: 'Five friends with a voice in one ear each: that is who your team can play tonight.',
    off: (meters?: number, seconds?: number) =>
      meters === undefined ? 'not done' : `${meters.toFixed(1)} m off${seconds === undefined ? '' : isOnTime(seconds) ? ', on time' : `, ${Math.abs(seconds).toFixed(1)} s ${seconds < 0 ? 'early' : 'late'}`}`,
    key: (player: string, meters: number, seconds: number) => `White is what ${player} did, amber is you. Within ${meters} meters and ${seconds} seconds, an order counts as done.`,
    attack: 'Now attack it',
    again: 'Play it again',

    otherSide: 'Now walk into it',
    asThen: (team: string) => `The same round from the other side. All five of ${team} do what they did that day. They do not react to you.`,
    roam: (touch: boolean): string => (touch ? 'Hold a finger where you want to go.' : 'Arrow keys, or hold the mouse.'),
    skip: 'Skip this',
    met: (player: string, place: string) => `You met ${player} at ${place}`,
    next: (player: string, id: string, place: string, seconds: number) => `${count(seconds, 'second')} later ${player} uses the ${ability(id)} ${at(id, place)}.`,
    stood: (player: string, id: string, seconds: number) => `${player} plays ${agent(id)}. You were ${count(seconds, 'second')} into the round.`,
    nobody: 'Nobody saw you',
    nobodySaw: 'In 30 seconds you met none of the five. From here on everybody plays as they like.',
    question: 'One last question',

    where: (player: string, id: string) => `Where will ${player}’s ${ability(id)} come from?`,
    later: (days: number, team: string, side: Side, map: string, opponent: string, n: number) =>
      `${count(days, 'day')} later: ${team} ${DOING[side]} on ${capital(map)} against ${opponent}, ${rounds(n)}. Point at the map.`,
    /** With a [place] when it was the right one by name, but not the corner of it that somebody pointed at. */
    result: (right: number, of: number, place?: string) => `${right} of ${of} came from ${place ?? 'there'}`,
    said: (player: string, id: string, place: string, n: number, of: number, p: number, league: number) =>
      `${player}’s ${ability(id)} came ${at(id, place)} in ${n} of ${of} rounds. The evening before, we had said ${percent(p)}. For any other team it is ${percent(league)}.`,
    one: 'One match, picked by us.',
    all: 'See how the others went',
    five: 'Play it with five friends',
  },

  /** Six real rounds for five friends, on the screen of a coach. */
  rehearse: {
    button: 'Rehearse this',
    about: (n: number, minutes: number) => `${rounds(n)}, about ${minutes} minutes, with five friends and their phones`,
    elsewhere: 'The public demo has rounds to rehearse only for',
    /** One of them: "NRG on Haven" */
    one: (team: string, map: string) => `${team} on ${capital(map)}`,
    tooFew: 'There is too little film with the agents they bring now to pick rounds for a rehearsal.',
    /** What to do then. */
    yourself: (link: Strong): ReactNode => <>What you have seen on a stream, you can {link('write down yourself')}.</>,

    map: (map: string) => `${capital(map)} from above, at night, with one of the rounds on it`,
    title: (team: string, map: string) => `Play ${team} on ${capital(map)} tonight`,
    intro: (team: string, n: number, minutes: number) =>
      `Five friends sit down as the five players of ${team}. A voice in one ear tells each of them where to go and what to use, as it really was. Your team plays against it: ${rounds(n)}, about ${minutes} minutes.`,
    why: 'Why these rounds?',

    seats: 'Five friends take a seat each',
    who: 'Friends, substitutes, academy players, staff: anybody who plays VALORANT.',
    scan: 'Everybody scans one code with their phone.',
    tap: 'Open yours here. On a computer, this page shows codes to scan.',
    apart: 'No app, no account. The phones do not have to be connected to each other: the clock of the game keeps them together.',
    open: 'Open it here',
    fewer: 'Fewer than five? Start with the first seats, which have the most to do. With only two, a scrim against a similar team shows as much.',
    local: 'This page runs on your own computer, so no phone can open these. Open a seat here, or use the page that is online.',

    game: 'You open a private game',
    /** [longest] is how many seconds somebody needs before a round, when a buy phase has fewer. */
    settings: (map: string, side: Side, longest?: number) => [
      `A custom game, Standard, on ${capital(map)}. The friends start as ${side === 'defense' ? 'defenders' : 'attackers'}.`,
      'In the lobby, switch on the replay and “Allow Cheats”. The replay shows later what worked. “Allow Cheats” is what VALORANT calls its own practice settings.',
      'In the game, press Esc and open Cheats. Switch on “Infinite Creds” and check that all five can buy everything.',
      ...(longest ? [`A buy phase has 30 seconds, and the longest setup here takes about ${longest}. So press “Pause Match Timer” when a buy phase begins, and again when all five say that they are ready.`] : []),
      'Everybody in it has agreed to this. Never use it in a real match.',
    ],

    rounds: 'Only you know what comes',
    secret: 'Do not show these to your team. Click a round to see it on the map.',
    own: (map: string) => `Play a round of your own on ${capital(map)}`,
    ownSeats: 'Everybody takes a seat',
    ownIntro: 'Somebody wrote this round by hand. A voice in one ear tells each friend where to go and what to use, and your team plays against it.',
    byHand: 'written by hand',
    flaws: 'Nobody could do this as it is written:',
    line: (id: string, n: number) => `${agent(id)}, line ${n}:`,
    flaw: ({ kind, name = '', meters = 0, seconds = 0 }: { kind: string; name?: string; meters?: number; seconds?: number }): string =>
      ({
        TooFar: `${Math.ceil(meters)} meters in ${seconds.toFixed(1).replace('.0', '')} seconds is too far.`,
        SpokenOver: 'the voice is still busy with the order before.',
        TooMany: 'that is more than one person can do in a round.',
        OutOfTime: 'the clock has to show something between 1:40 and 1:10, and no more than in the line above.',
        NoSuchPlace: `there is no place called “${name}” on this map.`,
        NoSuchAbility: `the voice has no words for “${name}”.`,
        Nowhere: 'it does not say where they wait for the round to start.',
      })[kind] ?? '',

    round: (n: number) => `Round ${n}`,
    source: (against: string, day: string, round: number, won: boolean) => `v ${against}, ${day}, round ${round}, ${won ? 'won' : 'lost'}`,
    habit: (player: string, id: string) => `${player}’s ${ability(id)}`,
    none: 'Not as usual, on purpose',
    dealt: 'As often as in the next match',
    dealtWhy: 'A habit comes up about as often as we expect it in the match. If it always came, your team would learn something that is not true.',
    forecast: 'Forecast',
    here: 'Here',

    after: 'Did it work?',
    afterWhy: (n: number, pass?: number) =>
      `Go through the replay and count the orders that were done.${pass ? ` From ${percent(pass)} on, ${rounds(n)} show more of this team than the best scrim against a similar one.` : ''}`,
    count: 'Count the orders',
    data: (team: string, n: number) => `Picked from ${rounds(n)} that ${team} played on this map and side with the same five agents. Match data by GRID.`,
  },

  /** A round that a coach writes line by line, because it is on no film. */
  write: {
    map: (map: string) => `${capital(map)} from above, at night, with the round you are writing on it`,
    title: 'Write a round yourself',
    intro: 'No film of a team? Something new on a stream? Write down what the five of them did. Where a person could not do that, this page says so.',
    example: 'This one is made up, to show how it works.',
    empty: 'Start with an empty one',
    point: 'Point at the map, and the line you are working on goes there.',
    five: 'What each of the five does',
    plays: 'Agent',
    before: 'Before the round',
    during: 'When the round is on',
    clock: 'Clock',
    what: 'What',
    where: 'Where',
    walk: 'Walk',
    wait: 'Wait',
    /** The voice has no words for some agents. */
    walker: (id: string) => `The voice has no words yet for what ${agent(id)} carries, so they only walk.`,
    /** For a walk that leads nowhere yet. */
    nowhere: 'Choose a place',
    /** For something that is used on the way. */
    here: 'Where they are',
    remove: 'Remove this line',
    putDown: 'Something to put down',
    order: 'Next order',
    fine: 'A person can do every line of this.',
    flawed: (ids: string[]) => `Nobody could do all of this. Look at ${and.format(ids.map(agent))}.`,
    hear: (id: string) => `Hear it as ${agent(id)}`,
    codes: 'Play it with five friends',
    keep: 'The whole round is in the address of this page. Copy it to keep the round or to send it.',
    code: (link: Strong): ReactNode => <>Whoever writes code can do the same in IntelliJ IDEA, {link('in Kotlin')}.</>,
    change: 'Change this round',
    another: 'Something else in mind? Write a round yourself',
  },

  /** One of the five seats, on the phone of whoever sits in it. */
  seat: {
    /** In a round that somebody wrote by hand, there is only the agent. */
    you: (player: string, id: string) => `Tonight you are ${player || agent(id)}`,
    /** [uses] says whether there is anything to use in one of the rounds. */
    how: (id: string, team: string, side: Side, map: string, n: number, uses: boolean) =>
      `${agent(id)}${team && ` for ${team}`}, ${DOING[side]} on ${capital(map)}. For ${rounds(n)}, a voice tells you where to go${uses ? ' and what to use' : ''}. After 30 seconds you play as you like.`,
    rules: (id: string) => [
      'One earbud of this phone goes in one ear. The other ear is for the game.',
      `Pick ${agent(id)}, and buy all abilities in every round.`,
      'Only in a private practice game in which everybody has agreed to this. Never in a real match.',
    ],
    test: 'Hear the voice',
    testAgain: 'Once more',
    silent: 'Nothing? Turn up the volume.',
    heard: 'I can hear it',
    loading: 'The voice is still loading.',
    loaded: 'The voice is on this phone now. From here on it needs no connection.',
    new: 'New to this?',
    warmUp: 'Warm up with a made-up round',
    /** After it: */
    real: 'Now the real rounds',
    warm: 'That was all there is to it. This round was made up. The others were really played.',
    round: (player: string, id: string, n: number, of: number) => `${player || agent(id)}, round ${n} of ${of}`,
    leave: 'All seats',

    ready: 'Wait for the buy phase',
    readyWhy: 'Tap when it begins. The voice tells you what to put down, one thing at a time.',
    setUp: 'It has begun',
    say: 'Say that you are ready.',
    later: 'The next order comes during the round',
    repeat: 'Say it again',
    go: 'Tap at 0:05',
    goWhen: 'on the clock of the buy phase',
    hands: 'Hands back on the keyboard',
    listen: 'Listen to the voice',
    stop: 'Too early? Stop',
    freeWhy: 'The voice is quiet until the next round.',
    next: (n: number) => `Round ${n}`,
    nextWhen: 'when its buy phase begins',
    last: 'That was the last one',
    lastWhy: 'Swap: whoever attacked takes a seat now. Or play these rounds once more.',
    again: 'Round 1 again',
  },

  /** After the evening: how much of it worked. */
  look: {
    map: (map: string) => `${capital(map)} from above, with a ring around the place of this order`,
    title: 'How many orders worked?',
    intro: 'Open the replay beside this page. For every order: did they use it inside the ring, and in these seconds? What you cannot see counts as not done.',
    who: 'Who had a seat?',
    walks: (ids: string[]) => `${and.format(ids.map(agent))} only ${ids.length > 1 ? 'walk' : 'walks'} in these rounds, so there is nothing to count.`,
    which: (round: number, of: number, player: string, id: string) => `Round ${round} of ${of}, ${player && `${player} on `}${agent(id)}`,
    before: 'before the round starts',
    between: (from: string, to: string) => `between ${from} and ${to} on the clock`,
    yes: 'Done',
    no: 'Not done',
    order: (n: number, of: number) => `Order ${n} of ${of}`,
    undo: 'One back',
    all: 'You have been through all of them.',
    nobody: 'Nobody had a seat.',
    again: 'Go through them again',
    back: 'Back to the rehearsal',
    done: (n: number, of: number) => `${n} of ${count(of, 'order')} done`,
    unfinished: (n: number) => `${count(n, 'order')} to go. The verdict waits for them.`,
    enough: (pass: number, seats: number, n: number) => `That is enough. With ${count(seats, 'friend')}, ${rounds(n)} need ${percent(pass)} to show more of a team than the best scrim against a similar one.`,
    short: (pass: number, seats: number, n: number) => `That is not enough. With ${count(seats, 'friend')}, ${rounds(n)} need ${percent(pass)} to show more of a team than the best scrim against a similar one.`,
    never: (seats: number) => `With ${count(seats, 'friend')}, no rehearsal shows more than the best scrim against a similar team.`,
    met: (met: number, similar: number, n: number) =>
      `Counted on ${matches(n)} of the past: rounds copied this well had ${percent(met)} of what a team then used in its next match. A scrim against a similar team had ${percent(similar)}.`,
    unproven: 'Nobody has measured yet whether that wins rounds.',
    copy: 'Copy the count',
    copied: 'Copied',
  },

  header: {
    match: 'Match',
    prepare: 'Prepare for the next match',
    replay: 'Replay a match',
    ourNext: (team: string) => `Us, ${team}`,
    next: (team: string) => `Next match v ${team}`,
    habits,
    nothing: 'nothing that repeats',
    noFilm: 'no film on these maps',
    print: 'Print',
    printAll: (sheets: number) => `Print all ${sheets}`,
    proof: 'Does it work?',
    nextMatch: 'next match',
    map: 'Map',
    team: 'Team to scout',
    us: 'Us',
    side: 'Side',
    /** Read out after the number on a tab. */
    counted: (n: number): string => (n === 1 ? ' habit' : ' habits'),
  },

  headline: {
    /** What all headlines share: "defending on Haven on ecos". */
    on: (side: Side, map: string, money?: number) => `${DOING[side]} on ${capital(map)}${money === undefined ? '' : ` ${IN_ROUNDS[money]}`}`,
    again: (n: number, team: string, on: string) => `${things(n)} ${team} will do again ${on}`,
    expect: (n: number, team: string, on: string) => `${things(n)} to expect from ${team} ${on}`,
    givesAway: (n: number, team: string, on: string) => `${things(n)} ${team} gives away ${on}`,
    if: (title: string, some: MayPick[]) => `${title}, if ${and.format(some.map(picks))}`,
    look: (n: number, team: string, on: string) => `${things(n)} worth a look: ${team} ${on}`,
    nothing: (team: string, on: string) => `Nothing sets ${team} apart ${on}`,
    noFilm: (team: string, on: string) => `No film of ${team} ${on}`,
    otherAgents: (team: string, n: number, on: string) => `${team} brought other agents: ${n === 1 ? 'the habit does' : 'the habits do'} not apply ${on}`,
    did: (who: string, on: string) => `What ${who} did ${on}`,
    film: (layer: Layer, who: string, n: number, on: string) =>
      `${{ operator: `Where ${who} held the Operator`, kills: `Where ${who} got ${count(n, 'kill')}`, utility: `${things(n)} ${who} did` }[layer]} ${on}`,
  },

  brief: {
    show: 'What to show',
    did: (ours: boolean) => `What ${ours ? 'we' : 'they'} did`,
    again: (ours: boolean) => `What ${ours ? 'we' : 'they'}’ll do again`,
    unlikely: (some: MayPick[]) => `${and.format(some.map((p) => `${picks(p)} ${percent(p.pick)} of the time`))}.`,
    if: (some: MayPick[]) => `If ${and.format(some.map((p, i) => `${p.who} ${i ? '' : 'picks '}${agent(p.agent)} (${percent(p.pick)})`))}.`,
    from: (uses: number) => `From ${count(uses, 'use')} of utility on film.`,
    seeAll: 'See them all, with filters',
    unseen: (team: string, map: string) => `The data has no earlier match of ${team} on ${capital(map)}.`,
    otherFilm: (film: [string, string[]][]) => `This is film of ${elsewhere(film)}.`,
    fromOtherFilm: (film: [string, string[]][]) => `The forecast comes from film of ${elsewhere(film)}.`,
    noReel: 'The film did not load. Reload the page to try again.',
    watch: (some: number, minutes: number, ours: boolean) => `${ours ? 'They will watch' : 'Watch'} ${rounds(some)} first: ${count(minutes, 'minute')}.`,
    watchOf: (some: number, all: number, minutes: number, of: number, ours: boolean) =>
      `${ours ? 'They will watch' : 'Watch'} ${some} of ${ours ? 'our' : 'their'} ${rounds(all)} first: ${minutes} of ${count(of, 'minute')}.`,
    showClips: (n: number) => `Show ${n === 1 ? 'it' : 'them'}`,
    kindOfRound: 'Kind of round',
    anyRound: 'Any round',
    look: 'Worth a look',
    lookBegun: 'under 50% the evening before',
    lookMoney: 'under 50% over all kinds of rounds',
    lookWhy: (ours: boolean) => `less than half the time, but clearly ${ours ? 'our' : 'their'} own`,
    graded: (words: { word: string; said: number; was: number }[], n: number) =>
      `${words.map((w) => `${WORDS[w.word as Verdict]}: said ${percent(w.said)}, came true ${percent(w.was)}`).join('. ')}. Graded on ${number(n)} habits.`,
    proof: 'See all the proof',
    silence: (n: number, team: string, map: string, ours: boolean) =>
      `${count(n, 'earlier match', 'earlier matches')} on ${capital(map)}, and nothing in them that ${
        ours ? 'an opponent could count on' : `sets ${team} apart. Prepare for the average team and spend the hour elsewhere`
      }.`,
    otherTeams: 'What follows is film of their players with other teams.',
    most: (map: string, side: Side, n: number) => `Most to say: ${capital(map)}, ${DOING[side]} (${habits(n)})`,
    /** For everybody who does not play the game. */
    terms: {
      title: 'Glossary',
      list: [
        [
          'Round',
          'Five attackers against five defenders. Before it starts there is time to buy equipment and to set up. It lasts up to 100 seconds. A spike planted in that time goes off 45 seconds later unless the defenders defuse it. After 12 rounds the teams switch sides. Whoever is first to win 13 wins the map, and at 12 to 12 there is overtime.',
        ],
        ['Habit', 'One player using the same ability from the same place, or planting the spike in the same place, clearly more often than others do.'],
        ['Spike', 'A bomb. The attackers want to plant it, and the defenders stop them or defuse it.'],
        ['Site', 'An area where the spike can be planted. A map has two or three of them: A, B and C.'],
        ['Agent, utility', 'An agent is the character a player picks for a map. Each has abilities of their own, such as smokes, walls and cameras. Players call them utility.'],
        ['Sentinel, setup', 'A sentinel is an agent who guards a site with traps, cameras and turrets. What they put down there is their setup.'],
        ['Operator', 'The most expensive sniper rifle, Op for short. One shot is usually enough.'],
        ['Pistol round', 'The first round of each half. Nobody has much money, so everybody plays with a pistol.'],
        ['Eco, half buy, full buy', 'How much a team spends on equipment in a round: next to nothing, a part of what it would like, or all of it.'],
        ['Lock, Likely, Lean', 'The chance that a habit shows up in a round: 70% or more, 50% or more, 30% or more.'],
        ['Points, 95% range', 'Points are the difference between two percentages: from 50% to 43% is −7 points. The 95% range allows for luck: the true value is most likely somewhere in it.'],
      ],
    },
  },

  habit: {
    /** "Viper wall", "plants on C" */
    did: (s: Spot) => (s.family === 'plant-spot' ? `plants on ${s.what}` : `${agent(s.agent)} ${ability(s.what)}`),
    /** The same with the place: "Viper wall from B Site", "plants on C near C Window". */
    full: (s: Spot): string => {
      if (s.family !== 'plant-spot') return `${en.habit.did(s)} ${at(s.what, s.place)}`
      const beside = besideOf(s)
      return en.habit.did(s) + (beside ? ` near ${beside}` : '')
    },
    legend: { chance: 'chance in a round', others: 'what others do', seen: 'seen', notSeen: 'not seen' },
    notPicked: (id: string) => `Did not pick ${agent(id)} this time`,
    notNow: 'not this time',
    ifPicked: (id: string, chance: number) => `on ${agent(id)}, which they pick ${percent(chance)} of the time`,
    /** How often we expect it in the [of] rounds of a side, or in those that are left. */
    expect: (low: number, high: number, of: number) => `${range(low, high, of)} rounds`,
    ahead: (low: number, high: number, of: number) => `${range(low, high, of)} to come`,
    left: (n: number) => `${n} to come`,
    seen: (n: number, of: number) => `seen in ${n} of ${of}`,
    over: 'side over',
    which: 'Which rounds?',
    sample: (m: number, r: number, anyKind: boolean, league: number) => `${matches(m)}, ${rounds(r)}${anyKind ? ' of any kind' : ''}; others ${percent(league)}`,
    tells: (ours: boolean) => `When ${ours ? 'they see' : 'you see'} it:`,
    usually: (p: number) => `, usually ${percent(p)}`,
    /** Always from the side of the attack, because that is who chooses the site. */
    fate: (who: Attacker, parts: Won[], strong: Strong): ReactNode => (
      <>
        With it, {{ attacks: 'attacks', we: 'we', they: 'they' }[who]} won{' '}
        {parts.map((p, i) => (
          <Fragment key={p.site ?? ''}>
            {i > 0 && ', '}
            {strong(`${p.won} of ${p.rounds}`)} {p.site ? `on ${p.site}` : 'rounds'}
          </Fragment>
        ))}
        .
      </>
    ),
    why: (film: number, r: number, id: string | undefined, said: number) => `Film says ${percent(film)}, from ${rounds(r)}${id ? ` on ${agent(id)}` : ''}. We said ${percent(said)}:`,
    recent: (league: number) => `recent matches count more, and the less film there is, the closer we stay to the ${percent(league)} that everybody else does.`,
    old: (age: number, fades: number, league: number) =>
      `the newest of it is ${age} days old, and for this ability film counts half after ${fades} days. So we stay closer to the ${percent(league)} that everybody else does.`,
    tell: (ours: boolean, site: string, chance: number, r: number, usual: number, strong: Strong): ReactNode => (
      <>
        {strong(`When ${ours ? 'they see' : 'you see'} it:`)} the round went to {site} in {percent(chance)} of {number(r)} league rounds, instead of {percent(usual)}.
      </>
    ),
    before: (seconds: number) => `Usually set up ${seconds} seconds before the barriers drop.`,
    atOnce: 'Usually the moment the barriers drop.',
    after: (seconds: number) => `Usually ${count(seconds, 'second')} in.`,
    anyMoney: 'What they can afford hardly changes it.',
    rounds: 'Rounds to look up on the VOD',
    lost: (lost: number, of: number, ours: boolean) => `${ours ? 'We' : 'They'} lost ${lost} of ${of} rounds with it. Those are outlined, so start there.`,
    noSite: (n: number) => `In ${rounds(n)} the attack never got onto a site.`,
    noAdvice: (link: Strong): ReactNode => <>This says where to look, not where to go: attacking where a setup fell before {link('could not be proven to help')}.</>,
    /** "3 of 12" */
    of: (n: number, of: number) => `${n} of ${of}`,
    round: (n: number, seen: boolean, attack?: { site?: string; won: boolean }) =>
      `Round ${n}: ${seen ? 'seen' : 'not seen'}${attack ? `, attack ${attack.site ? `went to ${attack.site}` : 'never got onto a site'} and ${attack.won ? 'won' : 'lost'}` : ''}`,
  },

  setups: {
    worst: (site: ReactNode, cost: number, some: MayPick[]): ReactNode => (
      <>
        Worst site to hit in the first 35 seconds: {site}, {points(cost)} points of win chance{some.length > 0 && ` if ${or.format(some.map(picks))}`}.
      </>
    ),
    why: 'Why',
    avoid: 'Where not to run early',
    title: 'Where they set up',
    /** After the name of the player. */
    on: (id: string) => `sets up ${agent(id)} on`,
    onIf: (id: string, pick: number) => `picks ${agent(id)} ${percent(pick)} of the time and then sets up on`,
    early: (cost: number) => `${points(cost)} pts if hit early`,
    most: 'Where most of their kit goes.',
    split: (rest: number) => `In the other ${percent(rest)} of rounds it is split between sites.`,
    sum: (chance: number, gain: number, site: string) => `The number on a site is that price times the chance: ${percent(chance)} of ${whole(gain)} is about ${whole(chance * gain)} on ${site}.`,
    trial: (gain: number) => `Where earlier briefs gave the setup even odds or better, early attacks won ${whole(gain)} percentage points less often than on the same site otherwise.`,
    trialUnproven: (r: number) => `That is from ${number(r)} rounds, too few to prove it, so take the warning as a hint.`,
  },

  /** What the league's rounds say about attacking a site early while something is set up on it. No advice where there is no proof. */
  cost: {
    /** Everything a sentinel puts down on a site. */
    all: agent,
    /** One ability: "a Cypher trip". */
    one: (id: string) => `a ${fullAbility(id)}`,
    holds: (into: string, gain: number, low: number, high: number, r: number) =>
      `Attacks that reach a site in the first 35 seconds win ${less(gain)} with ${into} set up on it (95% range ${points(low)} to ${points(high)}). That is our estimate for this map, from ${league(r)}. League-wide it held in both halves of them.`,
    elsewhere: (into: string, gain: number, low: number, high: number, r: number) =>
      `League-wide, attacks that run into ${into} in the first 35 seconds win less often. How much less on this map we cannot say: ${points(gain)} points, but ${points(low)} to ${points(high)} all fit the ${league(r)}.`,
    luck: (into: string, gain: number, low: number, high: number, r: number) =>
      `Attacks that ran into ${into} in the first 35 seconds won ${less(gain)} (95% range ${points(low)} to ${points(high)}, ${league(r)}). With this many questions asked at once that can still be luck, so do not count on it.`,
    unproven: (into: string, gain: number, low: number, high: number, r: number) =>
      `We could not prove that running into ${into} early costs anything: ${points(gain)} points, but ${points(low)} to ${points(high)} all fit the ${league(r)}.`,
  },

  standard: {
    title: (map: string) => `What an average team does on ${capital(map)}`,
    bring: (id: string) => `If they bring ${agent(id)}`,
    picked: (p: number) => `as ${percent(p)} of line-ups do`,
    does: (id: string, place: string) => `${ability(id)} ${at(id, place)}`,
    rate: (p: number) => `${percent(p)} of rounds`,
  },

  minor: {
    plants: 'Where the spike goes down',
    plantsWhy: 'When they plant on that site, how often it is at the mark on the map.',
    traps: 'Looks like a habit, isn’t',
    trap: (film: number, chance: number) => `film ${percent(film)}, expect ${percent(chance)}`,
    standard: (n: number, more: boolean) => `${n} ${more ? 'more' : n === 1 ? 'thing' : 'things'} that every team does here`,
    league: (chance: number, league: number) => `${percent(chance)}, league ${percent(league)}`,
  },

  watch: {
    title: (ours: boolean): string => (ours ? 'What they will watch' : 'Watch these first'),
    all: (ours: boolean) => `Rounds ${ours ? 'we' : 'they'} lost with these habits on the map.`,
    from: (n: number, ours: boolean) => `From the ${n} rounds ${ours ? 'we' : 'they'} lost with these habits on the map, likely habits and recent film first.`,
    match: 'Match',
    round: 'Round',
    habits: 'Habits',
    attack: 'Attack',
    noSite: 'no site',
    hit: (site: string, clock: string) => `${site}, ${clock} left`,
  },

  lineup: {
    title: 'Who plays what',
    player: 'Player',
    agent: 'Agent',
    guards: 'Guards after 5 s',
    operator: 'Op',
    pistol: 'Pistol round',
    unknown: 'hard to say',
    mostLikely: (id: string, p: number) => `Most likely ${agent(id)}, ${percent(p)}`,
    noFilm: 'no film',
    note: '“Hard to say” means no agent reaches 33%. Op: chance of holding the Operator when the team has full buys. Where it is held from does not repeat, so we do not guess.',
  },

  stage: {
    label: 'Habits on the map',
    early: (cost: number) => `${points(cost)} pts early`,
    /** How wide a tag has to be for that, in pixels. */
    tag: 92,
    mark: (who: string, s: Spot, p: number): string => `${who}, ${en.habit.did(s)}, ${s.place}: ${percent(p)}`,
    standard: (id: string, what: string, place: string, rate: number) => `${agent(id)} ${ability(what)} ${at(what, place)}: ${percent(rate)} of rounds, league-wide`,
    key: {
      rings: 'seen in 2 matches',
      full: 'likelier than not',
      aim: 'where they aim it',
      plant: 'usual plant',
      heat: 'the darker, the longer',
      kill: 'a kill from here',
      kills: 'several kills from here',
      use: 'one use from here',
      uses: 'several in the same place',
    },
  },

  film: {
    sample: (layer: Layer, m: number, r: number) => `${{ utility: 'Utility used', kills: 'Kills', operator: 'Operators held' }[layer]} in ${matches(m)}, ${rounds(r)}.`,
    oversells: (said: number, was: number) =>
      `Counting film like this oversells: league-wide, what looks like a ${percent(said)} habit comes back ${percent(was)} of the time. A dot is where the player stood, not where it landed.`,
    holders: (likely: { name: string; p: number }[], strong: Strong): ReactNode => (
      <>
        On full buys of the next match, expect it with{' '}
        {likely.map(({ name, p }, i) => (
          <Fragment key={name}>
            {i > 0 && ', '}
            {strong(name)} {percent(p)}
          </Fragment>
        ))}
        .
      </>
    ),
    noHolder: 'Next match nobody in the likely line-up holds it in more than one full buy out of ten.',
    history: (link: Strong): ReactNode => <>Who holds it carries over to the next match. Where they hold it does {link('not')}, so read the map as history.</>,
    layer: 'Film layer',
    layers: { utility: 'Utility', operator: 'Operator', kills: 'Kills' } as Record<Layer, string>,
    /** Behind the largest number of a layer. */
    unit: { utility: ' uses', operator: ' of the time', kills: ' kills' } as Record<Layer, string>,
    player: 'Player',
    allPlayers: 'All players',
    notInLineup: '(not in this line-up)',
    ability: 'Ability',
    weapon: 'Weapon',
    everything: 'Everything',
    comp: 'Line-up with',
    anyAgent: 'Any agent',
    patch: 'Patch',
    allPatches: 'All patches',
    time: 'Time into the round',
    bands: ['up to 15 s', '15–40 s', 'later'],
    operatorBands: ['first 20 s', '20–40 s', 'later'],
    empty: 'Nothing on film with these filters. Choose all players, all patches or more of the round.',
  },

  /** While a match is on, a coach says round by round what happened. */
  live: {
    label: 'During the match',
    start: 'Match on?',
    how: (ours: boolean) => `After a round, tap its number and say what ${ours ? 'we' : 'they'} did. The forecast follows.`,
    ask: (round: number, ours: boolean) => `Round ${round}: did ${ours ? 'we' : 'they'} do it?`,
    clear: 'Clear all',
    picked: (who: ReactNode, id: string): ReactNode => (
      <>
        Is {who} on {agent(id)}?
      </>
    ),
    /** Behind that question. */
    likely: (p: number) => `${percent(p)} likely`,
    pickedLabel: (who: string, id: string) => `${who} on ${agent(id)}`,
    seen: (round: number, n: number) => `Round ${round}, ${habits(n)} seen`,
    unsaid: (round: number) => `Round ${round}, nothing said yet`,
    overtime: 'Add a round of overtime',
    habit: (round: number, who: string, s: Spot): string => `Round ${round}, ${who}, ${en.habit.did(s)}`,
    yes: 'Yes',
    no: 'No',
    none: 'None of these',
    rest: 'No to the rest',
    onward: (round: number) => `On to round ${round}`,
    andOn: (no: string, round: number) => `${no}, on to round ${round}`,
    done: 'Done',
  },

  /** A match that has been played, round by round. */
  replay: {
    before: 'Before',
    evening: 'The evening before. Nothing below has happened yet.',
    latest: (team: string) => `${team}’s latest match in the data.`,
    play: 'Play the rounds',
    pause: 'Pause',
    cell: (round: number, team: string, won: boolean, n: number) => `Round ${round}, ${team} ${won ? 'won' : 'lost'}, ${habits(n)} seen`,
    ahead: (round: number) => `Round ${round}, not played yet`,
    /** "Round 5, NRG full buy: The attack went A with 1:05 left. NRG won it." [money] is missing in a pistol round. */
    round: (r: { number: number; money?: number; site?: string; clock?: string; won: boolean }, team: string, attacking: boolean) =>
      `Round ${r.number}, ${r.money === undefined ? MONEY[0] : `${team} ${MONEY[r.money]}`}: ${attacking ? team : 'The attack'} ${
        r.site ? `went ${r.site}${r.clock ? ` with ${r.clock} left` : ''}` : 'never got onto a site'
      }. ${team} ${r.won ? 'won' : 'lost'} it.`,
    score: (said: number, did: number, strong: Strong): ReactNode => (
      <>
        We said {strong(said)}, they did it {strong(did)} times
      </>
    ),
    whole: (said: number, did: number) => `· whole match ${said} and ${did}`,
  },

  proof: {
    back: 'Back to the brief',
    said: 'We said',
    did: 'They did',
    happened: 'It happened',
    forecast: 'Our forecast',
    film: 'Percentages counted from film',
    numbers: 'Show the numbers',

    lock: {
      title: (was: number) => `When we call it a lock, it happens ${percent(was)} of the time`,
      how: (graded: number, dots: number) =>
        `We replayed the calendar. Before each of ${graded} professional matches the tool wrote down what sets both teams apart and will come back. It knew the matches before it, who plays and on which maps. Then we counted. Every dot is one of the ${dots} matches in which a habit got its chance.`,
      agent: 'A habit needs its agent. The brief prints the chance that they pick it, and the habit is graded in the rounds in which they did.',
      word: 'Our word',
      filmSaid: 'Film said',
      habits: 'Habits graded',
      ours: 'Matches of Cloud9 and Cloud9 GC',
      others: 'All other matches',
      label: (n: number) => `${n} matches. The number of times we said habits would show up against the number of times they did. The dots lie along the diagonal.`,
      match: 'Match',
      diagonal: 'exactly as said',
      x: 'times we said it would happen',
      y: 'times it happened',
      tip: (said: number, did: number) => `said ${said}, did ${did}`,
    },

    evenings: {
      title: (friends: number, done: number, scrim: number) =>
        `Counted on film, five friends who get ${percent(done)} right show ${percent(friends)} of what comes. A scrim against a similar team shows ${percent(scrim)}.`,
      how: (graded: number, uses: number, done: number) =>
        `Before ${graded} of these matches we asked: how much of what a team then used in the first half minute could its opponent have met the evening before, the same ability from the same place? ${number(uses)} abilities. The friends do ${percent(done)} of what they are told, because people miss things. Nobody has film of scrims, so a scrim here is as many rounds from the matches of another team, picked at random.`,
      can: (l: { seats: number; metersOff: number; asked: number; problems: number; pauses: number }) =>
        `Can a person follow the voice? We calculated it for ${number(l.seats)} seats, each of them one player in one round. Whoever does every order is ${l.metersOff.toFixed(1)} meters away from where the player was, on average, and uses ${percent(l.asked)} of what the player used. Once a round has started, ${l.problems ? `${count(l.problems, 'order')} asked for more than a person can do` : 'no order asks for more than a person can do'}. Before ${percent(l.pauses)} of the rounds, somebody needs longer than the buy phase, so you pause the clock.`,
      learned: 'To meet something is not to learn it. Nobody has measured yet whether it wins rounds.',
      length: 'How long you practice',
      rounds,
      evening: 'The evening before',
      met: 'Met of the next match',
      any: 'A scrim against any other team',
      similar: 'A scrim against one of the five teams with the most similar agents',
      best: 'The best rounds of such a team, without a mistake',
      friends: (done: number) => (done === 1 ? 'Five friends who do every order' : `Five friends who do ${percent(done)} of their orders`),
      film: 'Everything on the film the rounds are picked from',
      note: (similar: { met: number; within: number }, best: { met: number; within: number }) =>
        `Side by side, the friends who do 70% lead the scrim by ${(similar.met * 100).toFixed(1)} points (± ${(similar.within * 100).toFixed(1)}) and its best rounds by ${(best.met * 100).toFixed(1)} (± ${(best.within * 100).toFixed(1)}).`,
    },

    briefs: {
      title: (miss: number, of: number) => `Briefs on Cloud9’s opponents: off by ${miss} in ${of}, on average`,
      all: (n: number, said: number, did: number) =>
        `All ${n} briefs on opponents of Cloud9 and Cloud9 GC with a habit that got its chance, the good days and the bad. Too many here and too few there cancel out: over all of them we said ${said} times and they did it ${did} times. Open one and play the match against it, round by round.`,
      /** For [unseen] of these there was nothing to learn from. */
      others: (n: number, unseen: number) =>
        `The other ${n} briefs have nothing to count. For ${unseen} of them the data had no earlier match of that team on these maps. The rest had no numbered habit, or only on agents that stayed home: most of what a team does is what every team does, and then the brief says so.`,
      opponent: 'Opponent',
    },

    repeats: {
      title: (worse: number, of: number) => `On ${worse} of ${of} questions about a team, film percentages did worse than the league average`,
      chance: (worse: number, of: number, places: number) =>
        `Something seen in 8 of 12 rounds is part habit and part chance, and only the habit comes back. Counting cannot tell them apart. On ${worse} questions you would have prepared better by assuming the opponent is an average team, by more than luck explains. We asked all ${of} about every team; ${places} of them ask where somebody stands at one moment of the round.`,
      evening: 'The top of this list deserves your evening. The bottom does not: which site they attack, how fast, who dies first and where the Operator holds change from match to match.',
      scale: (forecast: number, film: number) =>
        `The scale is the share of the league average’s error (Brier score) that goes away once you use what you know about the team. Too long for the chart: which agent a player picks, ${percent(forecast)} for the forecast and ${percent(film)} for film.`,
      label: 'For each kind of tendency, how much better than the league average the next match was predicted by our forecast and by percentages counted from film.',
      head: ['Tendency', 'Forecast', 'Film'],
      worse: 'worse',
      better: 'better than the league average',
      no: 'Does not carry over',
      tip: (title: string, forecast: string, film: string) => `${title}: forecast ${forecast}, film ${film}`,
      /** The pipeline names the questions in English. */
      question: (_id: string, title: string) => title,
    },

    fade: {
      title: 'What you scouted about a defender is gone after 30 seconds',
      why: 'Teams leave the barriers the way they always do, and then they play the round. Scouting pays for the opening seconds. That is where this tool looks. The scale is the same as above: at 0%, scouting tells you nothing new.',
      label: 'How much better than the league average we know a defender’s place, by seconds into the round. It halves by twenty seconds and is almost gone at thirty.',
      site: 'Which site a defender guards',
      place: 'Where exactly they stand',
      into: 'Into the round',
      seconds: (n: number) => `${n} s`,
    },

    honesty: {
      title: (said: number, was: number) => `Film says ${percent(said)}. Expect ${percent(was)}.`,
      why: 'We pull every percentage towards the league average, hard when there is little film and softly when there is a lot. How hard is learned from earlier matches. What is left can be taken at its word.',
      label: 'How often a habit came back in the next match, against what was said before it. Our forecast follows the diagonal. Film percentages stay below it.',
      head: ['Said between', 'Forecast came true', 'Film came true'],
      between: (low: number, high: number) => `${low} and ${high}%`,
      x: 'said before the match',
      y: 'came true',
      tip: (line: string, said: number, was: number, n: number) => `${line} said ${percent(said)}, it happened ${percent(was)} of ${number(n)} times`,
    },

    purse: {
      title: (full: number, eco: number) => `The same habits: ${percent(full)} of full buys, ${percent(eco)} of ecos`,
      why: 'Utility costs credits, so what they can afford moves the odds. Choose the kind of round above the habits and the brief follows. During a match, a trip that is missing on an eco hardly counts against the habit.',
      again: (afterLoss: number, afterWin: number) =>
        `Losing does not make them stop. From one full buy to the next, a habit came back ${percent(afterLoss)} of the time after a lost round and ${percent(afterWin)} after a won one.`,
      knowing: 'We say, knowing the money',
      say: 'We say',
      round: 'Round',
      rounds: 'Rounds',
      note: (said: number) => `By the equipment of the whole team: an eco is below 10,000 credits, a half buy below 18,000. For any round the briefs said ${percent(said)} on average.`,
    },

    answers: {
      title: (asked: number) => `We tested ${asked} ideas about running into a setup. Only Cypher’s could be proven.`,
      cypher: (a: { into: number; intoRounds: number; away: number; awayRounds: number; gain: number; low: number; high: number }, asked: number) =>
        `Attacks that reach a site in the first 35 seconds won ${percent(a.into)} of ${number(a.intoRounds)} rounds with Cypher set up on it and ${percent(a.away)} of ${number(a.awayRounds)} with his setup elsewhere. Compared on the same site of the same map, that is ${whole(a.gain)} points (95% range ${whole(a.high)} to ${whole(a.low)}). With ${asked} tests something always looks good, so an answer had to survive a correction for that and hold in both halves of the calendar.`,
      ownMap: 'A brief uses the figure for its map, from the matches before it. So it can differ from this one.',
      lines: (low: number, high: number) =>
        `We drew two lines by hand: 35 seconds for early and 18,000 credits for a full buy. Drawn elsewhere, the cost stays between ${whole(low)} and ${whole(high)} points.`,
      hunches: (thin: { gain: number; low: number; high: number }, beaten: { gain: number; low: number; high: number }) =>
        `Two hunches did not pass either. Hit the site they should guard less than others do: ${effect(thin)}. Hit the site that fell more often than usual in earlier matches while the same utility was up: ${effect(beaten)}, too close to luck after so many questions. So a brief shows you the rounds they lost with a setup. It does not tell you where to go.`,
      trial: (live: { gain: number; low: number; high: number; rounds: number }, printed: { gain: number; rounds: number }) =>
        `Would the brief have helped? Where it gave the setup even odds or better and was kept up to date during the match, early attacks won ${whole(live.gain)} points less often than on the same site otherwise (${whole(live.high)} to ${whole(live.low)}, ${number(live.rounds)} rounds). As printed the evening before, the figure is ${whole(printed.gain)}, but ${number(printed.rounds)} rounds are too few to prove it.`,
      label: (n: number, proven: number) =>
        `${n} ranges for the effect of attacking into a setup on the chance to win the round. ${proven} of them are proven, all for what Cypher sets up and the first 35 seconds: clearly below zero, and in both halves of the data.`,
      head: ['Attacking into', 'Points', 'Range (95%)', 'Rounds into it', 'Rounds elsewhere'],
      setup: (id: string, when: Tempo) => `${agent(id)}'s setup, ${tempo(when)}`,
      ability: (id: string, when: Tempo) => `${capital(id.replaceAll('-', ' '))}, ${tempo(when)}`,
      range: (low: number, high: number) => `${points(low)} to ${points(high)}`,
      costs: 'costs rounds',
      wins: 'wins rounds',
      tip: (a: { gain: number; low: number; high: number }, n: number) => `${effect(a)}, ${number(n)} rounds`,
    },

    honest: {
      title: 'How we kept ourselves honest',
      peeking: ['No peeking', 'The code replays the calendar. A forecast is handed out before the match it is about becomes evidence, and there is no other way to get one.'],
      tuning: (first: number, from: string, graded: number) => [
        'No tuning on the test',
        `The ${first} matches before ${date(from)} are for learning only. From then on everything that is learned, down to where the spots on a map are, is rebuilt at six points along the calendar from the matches played so far. Only the ${graded} matches that came after count.`,
      ],
      hand: [
        'Set by hand',
        'When an attack counts as early, what a full buy is, and how close two trips must stand to be the same spot. We chose these with the data in view. The method page shows how little changes when they move.',
      ],
      code: ['Same code on stage', 'The forecast that follows a match round by round is the Kotlin engine that was graded here, compiled to JavaScript.'],
      data: (r: { matches: number; games: number; rounds: number; casts: number; teams: number; from: string; to: string }) => [
        'Data',
        `${number(r.matches)} matches, ${number(r.games)} maps, ${number(r.rounds)} rounds and ${number(r.casts)} abilities of ${r.teams} teams, ${date(r.from)} to ${date(r.to)}. This site shows the matches of Cloud9, Cloud9 GC and their opponents.`,
      ],
      open: 'Open a brief',
      readCode: 'Read the code',
      readMethod: 'Read the method',
      credits:
        'Match data by GRID. © GRID eSports GmbH and Riot Games. A fan-made project for the Cloud9 x JetBrains hackathon, not endorsed by Riot Games, Cloud9, JetBrains or GRID. Floor plans are drawn from where players walked, not from game files.',
      licenses: 'Licenses:',
      libraries: 'libraries',
      typeface: 'typeface',
    },
  },
}

const less = (gain: number) => `${whole(gain)} percentage points ${gain < 0 ? 'less' : 'more'} often`
const league = (r: number) => `${number(r)} league rounds before this match`
const effect = (a: { gain: number; low: number; high: number }) => `${points(a.gain)} points (${points(a.low)} to ${points(a.high)})`
const tempo = ({ early, seconds }: Tempo) => `${early ? 'first' : 'after'} ${seconds} s`

export type Language = typeof en
