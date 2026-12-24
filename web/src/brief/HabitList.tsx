import { useEffect, useRef } from 'react'
import type { Brief, Tell, Verdict } from '../data/types'
import { percent, placeLine, shortDate } from '../data/words'
import { asked, expected, verdictOf, type LiveForecast } from '../engine'
import { ChanceBar } from '../ui/Chance'
import { NumberedSquares, Squares } from '../ui/Squares'
import type { Marks } from './live'
import type { Habit } from './model'

interface Props {
  habits: Habit[]
  brief: Brief
  /** Team names by id. */
  names: Record<string, string>
  forecasts: Map<string, LiveForecast>
  active: string | null
  onActive: (key: string | null) => void
  open: string | null
  onOpen: (key: string | null) => void
  /** Rounds of this side that have been played, of the total. Zero before the match. */
  played: number
  total: number
  /** Set while tracking a match by hand. */
  marks?: Marks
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

function Row({ habit, ...p }: { habit: Habit } & Props) {
  const ref = useRef<HTMLLIElement>(null)
  const { spot } = habit
  const forecast = p.forecasts.get(habit.key)!
  const isOpen = p.open === habit.key
  const isActive = p.active === habit.key
  const today = spot.actual?.slice(0, p.played) ?? ''
  const left = p.total - p.played
  const full = forecast.probability >= 0.5
  const lead = leadsTo(spot.tell)

  useEffect(() => {
    if (isOpen) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [isOpen])

  return (
    <li
      ref={ref}
      onPointerEnter={() => p.onActive(habit.key)}
      onPointerLeave={() => p.onActive(null)}
      className={`-mx-3 rounded-lg px-3 transition-colors ${isActive ? 'bg-sky-soft/60' : ''}`}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => p.onOpen(isOpen ? null : habit.key)}
        onFocus={() => p.onActive(habit.key)}
        onBlur={() => p.onActive(null)}
        className="grid w-full grid-cols-[30px_minmax(0,1fr)_auto] items-start gap-x-3 py-3 text-left"
      >
        <span
          className={`border-echo mt-0.5 grid size-[30px] place-items-center rounded-full border-[2.5px] text-sm font-extrabold ${full ? 'bg-echo text-cloud' : 'bg-cloud text-ink'}`}
        >
          {habit.number}
        </span>
        <span className="min-w-0">
          <span className="block text-[17px] leading-tight">
            <b className="font-bold">{habit.who}</b> {habit.what}
          </span>
          <span className="text-ink-2 block text-sm">
            {placeLine(spot.what, spot.place)}
            {lead && (
              <span className="text-ink">
                , then <b className="font-bold">{lead.site}</b> {percent(lead.chance)} <span className="text-ink-2">(usually {percent(lead.usual)})</span>
              </span>
            )}
          </span>
        </span>
        <span className="text-right leading-none">
          <span className="flex items-baseline justify-end gap-2">
            <span className="text-sm font-semibold">{WORDS[verdictOf(forecast)]}</span>
            <span className="text-[28px] font-extrabold font-stretch-expanded">{percent(forecast.probability)}</span>
          </span>
          <span className="text-ink-2 mt-1 block text-[13px]">
            {p.total === 0 ? `${expected(forecast, 12)} rounds` : left === 0 ? 'side over' : left <= 2 ? `${left} to come` : `${expected(forecast, left)} ${p.played ? 'to come' : 'rounds'}`}
          </span>
        </span>
        <span className="col-span-2 col-start-2 mt-2">
          <ChanceBar p={forecast.probability} league={forecast.league} />
        </span>
        <span className="col-span-2 col-start-2 mt-2 flex min-h-4 flex-wrap items-center gap-x-2 gap-y-1">
          {p.played > 0 && spot.actual ? (
            <Squares rounds={today} ahead={spot.actual.length - today.length} size="big" now={p.played - 1} />
          ) : (
            spot.tape.slice(0, 3).map((t) => <Squares key={t.match} rounds={asked(t.rounds)} />)
          )}
          <span className="text-ink-2 ml-auto text-[13px]">league {percent(forecast.league)}</span>
          {p.played > 0 && !spot.actual && <span className="text-ink-2 text-[13px]">Did not play {habit.what.split(' ')[0]} this time</span>}
        </span>
      </button>
      {p.marks && <Tracker habit={habit} marks={p.marks} />}
      {isOpen && <Evidence habit={habit} brief={p.brief} names={p.names} />}
    </li>
  )
}

/** Twelve squares to tap while the match is on. */
function Tracker({ habit, marks }: { habit: Habit; marks: Marks }) {
  const rounds = marks.of(habit.key)
  return (
    <div className="flex flex-wrap gap-1 pb-3 pl-[42px]" role="group" aria-label={`Rounds of ${habit.who}'s ${habit.what}`}>
      {[...rounds].map((c, i) => (
        <button
          key={i}
          type="button"
          onClick={() => marks.turn(habit.key, i)}
          aria-label={`Round ${i + 1}: ${c === '1' ? 'seen' : c === '0' ? 'not seen' : 'not marked'}`}
          className={`grid size-8 place-items-center rounded-md text-[13px] font-semibold ${
            c === '1' ? 'bg-echo text-cloud' : c === '0' ? 'bg-ink-3 text-cloud' : 'border-line text-ink-3 hover:border-ink-3 border'
          }`}
        >
          {c === '1' ? '✓' : c === '0' ? '✕' : i + 1}
        </button>
      ))}
    </div>
  )
}

function Evidence({ habit, brief, names }: { habit: Habit; brief: Brief; names: Record<string, string> }) {
  const { spot } = habit
  const opponent = (ids: string[]) => ids.filter((id) => id !== brief.team).map((id) => names[id])[0]
  const thin = spot.matches <= 4
  const lead = leadsTo(spot.tell)
  return (
    <div className="animate-rise text-ink-2 pb-4 pl-[42px] text-sm">
      <p>
        On film it happened in {percent(spot.film)} of {spot.rounds} rounds. We {spot.p < spot.film ? 'say less' : 'say more'} because{' '}
        {thin ? `${spot.matches} ${spot.matches === 1 ? 'match is' : 'matches are'} thin evidence and ` : 'recent matches count more and '}
        the league does it {percent(spot.league)} of the time.
      </p>
      {lead && (
        <p className="text-ink mt-2">
          <b>When you see it:</b> the round went to {lead.site} in {percent(lead.chance)} of {spot.tell!.rounds.toLocaleString('en')} league rounds, instead of{' '}
          {percent(lead.usual)}.
        </p>
      )}
      <table className="mt-3 w-full">
        <caption className="text-ink mb-1 text-left font-semibold">Rounds to look up on the VOD</caption>
        <tbody>
          {spot.tape.map((t) => {
            const m = brief.film[t.match]!
            const seen = [...t.rounds].filter((c) => c === '1').length
            return (
              <tr key={t.match}>
                <th scope="row" className="py-1 pr-3 text-left font-normal whitespace-nowrap">
                  {shortDate(m.date)}
                </th>
                <td className="max-w-28 truncate py-1 pr-3">v {opponent(m.teams)}</td>
                <td className="py-1 pr-3">
                  <NumberedSquares rounds={t.rounds} from={t.from ?? 1} />
                </td>
                <td className="text-ink py-1 text-right whitespace-nowrap tabular-nums">
                  {seen} of {asked(t.rounds).length}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** The site this gives away, when it moves the odds by enough to act on. */
function leadsTo(tell?: Tell) {
  if (!tell) return undefined
  const lift = tell.sites.map((s, i) => s - tell.base[i]!)
  const top = lift.indexOf(Math.max(...lift))
  return lift[top]! >= 0.1 ? { site: 'ABC'[top]!, chance: tell.sites[top]!, usual: tell.base[top]! } : undefined
}
