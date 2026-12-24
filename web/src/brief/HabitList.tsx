import { useEffect, useRef } from 'react'
import type { Brief, MapBrief, Spot, Verdict } from '../data/types'
import { abilityName, agentName, capital, count, daysBetween, longDate, percent } from '../data/words'
import { asked, expected, inRoundsWith, MONEY, verdictOf, type LiveForecast } from '../engine'
import { ChanceBar } from '../ui/Chance'
import { NumberedSquares, Squares } from '../ui/Squares'
import { HALF, type Marks } from './live'
import { fateOf, leadsTo, lostIn, SAFE_PICK, whereOf, type Fate, type Habit } from './model'
import { NumberMark } from './NumberMark'
import { Cost } from './SetupCard'

interface Props {
  habits: Habit[]
  brief: Brief
  map: MapBrief
  /** The day of the match, or the last day of the data for a match that is still to come. */
  day: string
  /** Team names by id. */
  names: Record<string, string>
  /** After the rounds played so far, for any round to come. */
  forecasts: Map<string, LiveForecast>
  /** The same for the kind of round the coach asks about. */
  shown: Map<string, LiveForecast>
  money?: number
  active: string | null
  onActive: (key: string | null) => void
  open: string | null
  onOpen: (key: string | null) => void
  /** Rounds of this side that have been played, of the total. Zero before the match. */
  played: number
  total: number
  /** Set while tracking a match by hand. */
  marks?: Marks
  /** This is our own team, so the others are reading it. */
  ours: boolean
  /** The letters of the map's sites. */
  sites: string[]
}

export function HabitList(p: Props) {
  return (
    <ol className="divide-line divide-y">
      {p.habits.map((h) => (
        <Row key={h.key} habit={h} {...p} />
      ))}
    </ol>
  )
}

/** What we call a chance. The proof page grades each of these words. */
const WORDS: Partial<Record<Verdict, string>> = { LOCK: 'Lock', LIKELY: 'Likely', LEAN: 'Lean' }
const IN_ROUNDS = ['in pistol rounds', 'on ecos', 'on half buys', 'on full buys']

/** How to read a row. */
export function Legend() {
  return (
    <ul className="text-ink-2 mt-3 flex flex-wrap gap-x-3.5 gap-y-1 text-[13px]">
      <li className="flex items-center gap-1.5">
        <span className="bg-echo h-2 w-5 rounded-full" /> chance in a round
      </li>
      <li className="flex items-center gap-1.5">
        <span className="bg-ink h-3.5 w-[3px] rounded-full" /> what others do
      </li>
      <li className="flex items-center gap-1.5">
        <span className="bg-echo size-2.5 rounded-[2px]" /> seen
      </li>
      <li className="flex items-center gap-1.5">
        <span className="bg-line size-2.5 rounded-[2px]" /> not seen
      </li>
    </ul>
  )
}

function Row({ habit, ...p }: { habit: Habit } & Props) {
  const ref = useRef<HTMLLIElement>(null)
  const { spot } = habit
  const forecast = p.shown.get(habit.key)!
  const isOpen = p.open === habit.key
  const isActive = p.active === habit.key
  /** By hand, a side has twelve rounds and the marks say which of them are over. */
  const total = p.total || HALF
  const today = p.marks ? p.marks.of(habit.key).replace(/\.+$/, '').replaceAll('.', '-') : (spot.actual?.slice(0, p.played) ?? '')
  const left = total - (p.marks ? asked(today).length : p.played)
  /** They brought another agent, so the habit never got its chance. */
  const off = p.played > 0 && !spot.actual

  useEffect(() => {
    if (isOpen) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [isOpen])

  const when = () => {
    if (off) return 'not this time'
    if (p.money !== undefined) return IN_ROUNDS[p.money]
    if (left === 0) return 'side over'
    const begun = left < total
    return begun && left <= 2 ? `${left} to come` : `${expected(p.forecasts.get(habit.key)!, left)} ${begun ? 'to come' : 'rounds'}`
  }

  return (
    <li
      ref={ref}
      onPointerEnter={() => p.onActive(habit.key)}
      onPointerLeave={() => p.onActive(null)}
      className={`relative isolate before:absolute before:-inset-x-3 before:inset-y-1 before:-z-10 before:rounded-lg before:transition-colors ${isActive ? 'before:bg-sky-soft/60' : ''}`}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => p.onOpen(isOpen ? null : habit.key)}
        onFocus={() => p.onActive(habit.key)}
        onBlur={() => p.onActive(null)}
        className="grid w-full grid-cols-[30px_minmax(0,1fr)_auto] items-start gap-x-3 py-3 text-left"
      >
        <NumberMark number={habit.number} forecast={forecast} look="mt-0.5 size-[30px] border-[2.5px] text-sm" />
        <span className="min-w-0">
          <span className="block text-[17px] leading-tight">
            <b className="font-bold">{habit.who}</b> {habit.what} {whereOf(habit)}
          </span>
          <Condition spot={spot} off={off} played={p.played} />
        </span>
        <span className="text-right leading-none">
          <span className="flex items-baseline justify-end gap-2">
            <span className="text-sm font-semibold">{WORDS[verdictOf(forecast)]}</span>
            <span className="text-[28px] font-extrabold font-stretch-expanded">{forecast.percent}%</span>
          </span>
          <span className="text-ink-2 mt-1 block text-[13px]">{when()}</span>
        </span>
        <Consequence spot={spot} ours={p.ours} sites={p.sites} open={isOpen} />
        <span className="col-span-2 col-start-2 mt-2">
          <ChanceBar p={forecast.percent / 100} league={forecast.league} />
        </span>
        <span className="col-span-2 col-start-2 mt-2 flex min-h-4 flex-wrap items-center gap-x-2 gap-y-1">
          {today ? (
            <Squares rounds={today} ahead={(spot.actual?.length ?? total) - today.length} size="big" now={today.length - 1} />
          ) : (
            spot.tape.slice(0, 3).map((t) => <Squares key={t.match} rounds={asked(t.rounds)} />)
          )}
          <span className="text-ink-2 ml-auto text-[13px]">
            {count(spot.matches, 'match', 'matches')}, {count(spot.rounds, 'round')}; others {percent(forecast.league)}
          </span>
        </span>
      </button>
      {isOpen && <Evidence habit={habit} brief={p.brief} map={p.map} day={p.day} names={p.names} forecast={p.forecasts.get(habit.key)!} ours={p.ours} sites={p.sites} />}
    </li>
  )
}

/** What a habit depends on. */
function Condition({ spot, off, played }: { spot: Spot; off: boolean; played: number }) {
  const agent = agentName(spot.agent)
  if (off) return <span className="text-ink-2 block text-sm">Did not pick {agent} this time</span>
  if (played || (spot.pick ?? 1) >= SAFE_PICK) return null
  return (
    <span className="text-ink-2 block text-sm">
      on {agent}, which they pick {percent(spot.pick!)} of the time
    </span>
  )
}

/** Rounds a habit has to be on the map before the brief says how they ended. */
const ENOUGH = 8

/** What a habit gives away, and how the rounds with it ended. */
function Consequence({ spot, ours, sites, open }: { spot: Spot; ours: boolean; sites: string[]; open: boolean }) {
  const lead = leadsTo(spot.tell)
  const fate = fateOf(spot, sites)
  return (
    <span className="col-span-2 col-start-2 text-[15px]">
      {lead && (
        <span className="mt-0.5 block">
          When {ours ? 'they see' : 'you see'} it: <b className="font-extrabold">{lead.site}</b> <b className="font-bold">{percent(lead.chance)}</b>
          <span className="text-ink-2">, usually {percent(lead.usual)}</span>
        </span>
      )}
      {fate.rounds >= ENOUGH && (
        <span className="mt-0.5 block">
          {ours ? 'We' : 'They'} lost <b className="font-bold">{`${fate.lost} of ${fate.rounds}`}</b> rounds with it
          {fate.lost > 0 && !open && <span className="print:hidden">. <span className="font-semibold underline">Which ones?</span></span>}
        </span>
      )}
    </span>
  )
}

interface EvidenceProps {
  habit: Habit
  brief: Brief
  map: MapBrief
  day: string
  names: Record<string, string>
  forecast: LiveForecast
  ours: boolean
  sites: string[]
}

function Evidence({ habit: { spot }, brief, map, day, names, forecast, ours, sites }: EvidenceProps) {
  const price = map.prices.find((p) => p.subject === spot.what)
  const lead = leadsTo(spot.tell)
  const fate = fateOf(spot, sites)
  const defending = spot.family === 'defense-setup'
  /** "v NRG", or "KRÜ Esports v NRG" for film from another team. */
  const versus = (ids: string[], other?: string) => `${other ? `${names[other]} ` : ''}v ${names[ids.find((id) => id !== (other ?? brief.team))!]}`
  return (
    <div className="animate-rise text-ink-2 space-y-3 pb-4 pl-[42px] text-sm">
      <p>
        Film says {percent(spot.film)}, from {count(spot.rounds, 'round')} {spot.agent && `on ${agentName(spot.agent)}`}. We said {percent(spot.p)}: <Reason spot={spot} age={daysBetween(brief.film[spot.tape[0]!.match]!.date, day)} />
      </p>
      {lead && (
        <p className="text-ink">
          <b>When {ours ? 'they see' : 'you see'} it:</b> the round went to {lead.site} in {percent(lead.chance)} of {spot.tell!.rounds.toLocaleString('en')} league rounds, instead of{' '}
          {percent(lead.usual)}.
        </p>
      )}
      {spot.second !== undefined && <p>{moment(spot.second)}</p>}
      {spot.shifts && <ByMoney spot={spot} forecast={forecast} />}
      {price && defending && (
        <p>
          <Cost price={price} into={`a ${abilityName(spot.what)}`} />
        </p>
      )}
      <section>
        <p className="text-ink font-semibold">Rounds to look up on the VOD</p>
        {fate.lost > 0 && <Losses fate={fate} ours={ours} />}
        <ul>
          {spot.tape.map((t) => {
            const m = brief.film[t.match]!
            const seen = [...t.rounds].filter((c) => c === '1').length
            return (
              <li key={t.match} className="mt-1.5">
                <span className="mb-0.5 flex justify-between gap-3">
                  <span>
                    {longDate(m.date)}: {versus(m.teams, t.team)}
                  </span>
                  <span className="text-ink whitespace-nowrap tabular-nums">
                    {seen} of {asked(t.rounds).length}
                  </span>
                </span>
                <NumberedSquares
                  rounds={t.rounds}
                  from={t.from ?? 1}
                  marked={(i) => t.rounds[i] === '1' && !!t.attack && lostIn(spot.family, t.attack[i]!)}
                  title={(i) => [t.rounds[i] === '1' ? 'seen' : 'not seen', t.attack && ending(t.attack[i]!)].filter(Boolean).join(', ')}
                />
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

/** Why the forecast is not what film says. */
function Reason({ spot, age }: { spot: Spot; age: number }) {
  const others = `the ${percent(spot.league)} that everybody else does`
  if (age <= spot.fades) return <>recent matches count more, and the less film there is, the closer we stay to {others}.</>
  return (
    <>
      the newest of it is {age} days old, and for this ability film counts half after {spot.fades} days. So we stay closer to {others}.
    </>
  )
}

function Losses({ fate, ours }: { fate: Fate; ours: boolean }) {
  return (
    <p>
      Rounds {ours ? 'we' : 'they'} lost with it are outlined. Start there. By where the attack went: {fate.parts.map((p) => `${p.site ?? 'no site'} ${p.lost} of ${p.rounds}`).join(', ')}.
    </p>
  )
}

/** "attack went to A and won" */
const ending = (end: string) => `attack ${end.toUpperCase() === 'X' ? 'never got onto a site' : `went to ${end.toUpperCase()}`} and ${end === end.toUpperCase() ? 'won' : 'lost'}`

function moment(second: number): string {
  if (second < -1) return `Usually set up ${-second} seconds before the barriers drop.`
  return second < 1 ? 'Usually the moment the barriers drop.' : `Usually at 0:${String(second).padStart(2, '0')}.`
}

/** Below this difference between the best and the worst kind of round, money is not worth a word. */
const MATTERS = 0.08

function ByMoney({ spot, forecast }: { spot: Habit['spot']; forecast: LiveForecast }) {
  const chances = MONEY.map((_, i) => inRoundsWith(i, spot, forecast).probability)
  if (Math.max(...chances) - Math.min(...chances) < MATTERS) return <p>What they can afford hardly changes it.</p>
  return (
    <dl className="text-ink flex gap-2">
      {MONEY.map((m, i) => (
        <div key={m} className="bg-sky-soft flex-1 rounded-lg px-2.5 py-1.5">
          <dt className="text-ink-2 text-[13px]">{capital(m)}</dt>
          <dd className="text-base font-bold">{percent(chances[i]!)}</dd>
        </div>
      ))}
    </dl>
  )
}
