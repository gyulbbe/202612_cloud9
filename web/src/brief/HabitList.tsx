import { useEffect, useRef } from 'react'
import type { Brief, MapBrief, Spot } from '../data/types'
import { capital, daysBetween, percent } from '../data/words'
import { asked, expected, inRoundsWith, verdictOf, type LiveForecast } from '../engine'
import { useLanguage } from '../language/Languages'
import type { Strong } from '../language/parts'
import { ChanceBar } from '../ui/Chance'
import { NumberedSquares, Squares } from '../ui/Squares'
import { HALF, type Marks } from './live'
import { fateOf, leadsTo, lostIn, SAFE_PICK, type Brought, type Fate, type Habit } from './model'
import { NumberMark } from './NumberMark'
import { Cost } from './SetupCard'

/** Whom they played in a match between two teams: "v NRG", or "KRÜ Esports v NRG" for film from another team. */
export type Versus = (teams: string[], other?: string) => string

interface Props {
  habits: Habit[]
  /** Those on agents that stayed home. */
  off: Set<string>
  brought: Brought
  brief: Brief
  map: MapBrief
  /** The day of the match, or the last day of the data for a match that is still to come. */
  day: string
  versus: Versus
  /** After the rounds played so far, for any round to come. */
  forecasts: Map<string, LiveForecast>
  /** The same for the kind of round the coach asks about. */
  shown: Map<string, LiveForecast>
  money?: number
  active: readonly string[]
  onActive: (...keys: string[]) => void
  open: string | null
  onOpen: (key: string | null) => void
  /** Rounds of this side that have been played, of as many as anybody knows of by then. Zero before the match. */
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
      {p.habits.map((h) => (p.off.has(h.key) ? <Off key={h.key} habit={h} /> : <Row key={h.key} habit={h} {...p} />))}
    </ol>
  )
}

/** How to read a row. */
export function Legend() {
  const t = useLanguage().habit.legend
  return (
    <ul className="text-ink-2 mt-3 flex flex-wrap gap-x-3.5 gap-y-1 text-[13px]">
      <li className="flex items-center gap-1.5">
        <span className="bg-echo h-2 w-5 rounded-full" /> {t.chance}
      </li>
      <li className="flex items-center gap-1.5">
        <span className="bg-ink h-3.5 w-[3px] rounded-full" /> {t.others}
      </li>
      <li className="flex items-center gap-1.5">
        <span className="bg-echo size-2.5 rounded-[2px]" /> {t.seen}
      </li>
      <li className="flex items-center gap-1.5">
        <span className="bg-line size-2.5 rounded-[2px]" /> {t.notSeen}
      </li>
    </ul>
  )
}

/** They brought another agent, so the habit never gets its chance. */
function Off({ habit }: { habit: Habit }) {
  const t = useLanguage().habit
  return (
    <li className="text-ink-2 grid break-inside-avoid grid-cols-[30px_minmax(0,1fr)_auto] items-start gap-x-3 py-3">
      <span className="border-line mt-0.5 grid size-[30px] place-items-center rounded-full border-[2.5px] text-sm font-extrabold">{habit.number}</span>
      <span className="min-w-0">
        <span className="block text-[17px] leading-tight">
          <b className="font-bold">{habit.who}</b> {t.full(habit.spot)}
        </span>
        <span className="block text-sm">{t.notPicked(habit.spot.agent!)}</span>
      </span>
      <span className="mt-1 text-[13px]">{t.notNow}</span>
    </li>
  )
}

function Row({ habit, ...p }: { habit: Habit } & Props) {
  const t = useLanguage()
  const ref = useRef<HTMLLIElement>(null)
  const { spot } = habit
  const forecast = p.shown.get(habit.key)!
  const isOpen = p.open === habit.key
  const isActive = p.active.includes(habit.key)
  const fate = fateOf(spot, p.sites)
  /** By hand, the marks say which rounds are over. */
  const total = p.marks?.rounds ?? (p.total || HALF)
  const today = p.marks ? p.marks.of(habit.key).replace(/\.+$/, '').replaceAll('.', '-') : (spot.actual?.slice(0, p.played) ?? '')
  const left = total - (p.marks ? asked(today).length : p.played)

  useEffect(() => {
    if (isOpen) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [isOpen])

  const when = () => {
    if (p.money !== undefined) return t.inRounds[p.money]
    // Whether a side is over, only the coach knows.
    if (left === 0) return p.marks ? t.habit.seen([...today].filter((r) => r === '1').length, total) : t.habit.over
    if (left < total && left <= 2) return t.habit.left(left)
    const range = expected(p.forecasts.get(habit.key)!, left)
    return left < total ? t.habit.ahead(...range, left) : t.habit.expect(...range, left)
  }

  return (
    <li
      ref={ref}
      onPointerEnter={() => p.onActive(habit.key)}
      onPointerLeave={() => p.onActive()}
      className={`relative isolate break-inside-avoid before:absolute before:-inset-x-3 before:inset-y-1 before:-z-10 before:rounded-lg before:transition-colors ${isActive ? 'before:bg-sky-soft/60' : ''}`}
    >
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={() => p.onOpen(isOpen ? null : habit.key)}
        onFocus={() => p.onActive(habit.key)}
        onBlur={() => p.onActive()}
        className="grid w-full grid-cols-[30px_minmax(0,1fr)_auto] items-start gap-x-3 py-3 text-left"
      >
        <NumberMark number={habit.number} forecast={forecast} look="mt-0.5 size-[30px] border-[2.5px] text-sm" />
        <span className="min-w-0">
          <span className="block text-[17px] leading-tight">
            <b className="font-bold">{habit.who}</b> {t.habit.full(spot)}
          </span>
          {!p.brought(spot) && (spot.pick ?? 1) < SAFE_PICK && <span className="text-ink-2 block text-sm">{t.habit.ifPicked(spot.agent!, spot.pick!)}</span>}
        </span>
        <span className="text-right leading-none">
          <span className="flex items-baseline justify-end gap-2">
            <span className="text-sm font-semibold">{t.verdicts[verdictOf(forecast)]}</span>
            <span className="text-[28px] font-extrabold font-stretch-expanded">{forecast.percent}%</span>
          </span>
          <span className="text-ink-2 mt-1 block text-[13px]">{when()}</span>
        </span>
        <Consequence spot={spot} fate={fate} ours={p.ours} />
        <span className="col-span-2 col-start-2 mt-2">
          <ChanceBar p={forecast.percent / 100} league={forecast.league} />
        </span>
        <span className="col-span-2 col-start-2 mt-2 flex min-h-4 flex-wrap items-center gap-x-2 gap-y-1">
          {today ? (
            <Squares rounds={today} ahead={total - today.length} size="big" now={today.length - 1} />
          ) : (
            spot.tape.slice(0, 3).map((t) => <Squares key={t.match} rounds={asked(t.rounds)} />)
          )}
          {!isOpen && fate.rounds >= ENOUGH && fate.lost > 0 && <span className="text-[13px] font-semibold underline print:hidden">{t.habit.which}</span>}
          <span className="text-ink-2 ml-auto text-[13px]">{t.habit.sample(spot.matches, spot.rounds, p.money !== undefined, forecast.league)}</span>
        </span>
      </button>
      {isOpen && <Evidence habit={habit} brief={p.brief} map={p.map} day={p.day} versus={p.versus} forecast={p.forecasts.get(habit.key)!} ours={p.ours} sites={p.sites} />}
    </li>
  )
}

/** Rounds a habit has to be on the map before the brief says how they ended. */
const ENOUGH = 8

/** What a habit gives away, and how the rounds with it ended. */
function Consequence({ spot, fate, ours }: { spot: Spot; fate: Fate; ours: boolean }) {
  const { habit: t, site } = useLanguage()
  const lead = leadsTo(spot.tell)
  return (
    <span className="col-span-2 col-start-2 text-[15px]">
      {lead && (
        <span className="mt-0.5 block">
          {t.tells(ours)} <b className="font-extrabold">{site(lead.site)}</b> <b className="font-bold">{percent(lead.chance)}</b>
          <span className="text-ink-2">{t.usually(lead.usual)}</span>
        </span>
      )}
      {fate.rounds >= ENOUGH && (
        <span className="mt-0.5 block">
          <Sites fate={fate} family={spot.family} ours={ours} />
        </span>
      )}
    </span>
  )
}

const bold: Strong = (text) => <b className="font-bold">{text}</b>

/** "With it, attacks won 4 of 10 on A, 0 of 5 on B." */
function Sites({ fate, family, ours }: { fate: Fate; family: Spot['family']; ours: boolean }) {
  const t = useLanguage().habit
  const defending = family === 'defense-setup'
  const sites = fate.parts.filter((p) => p.site)
  return t.fate(
    defending ? 'attacks' : ours ? 'we' : 'they',
    (sites.length ? sites : [{ rounds: fate.rounds, lost: fate.lost }]).map((p) => ({ ...p, won: defending ? p.lost : p.rounds - p.lost })),
    bold,
  )
}

interface EvidenceProps {
  habit: Habit
  brief: Brief
  map: MapBrief
  day: string
  versus: Versus
  forecast: LiveForecast
  ours: boolean
  sites: string[]
}

function Evidence({ habit: { spot }, brief, map, day, versus, forecast, ours, sites }: EvidenceProps) {
  const t = useLanguage()
  const price = map.prices.find((p) => p.subject === spot.what)
  const lead = leadsTo(spot.tell)
  const fate = fateOf(spot, sites)
  const defending = spot.family === 'defense-setup'
  const age = daysBetween(brief.film[spot.tape[0]!.match]!.date, day)
  return (
    <div className="animate-rise text-ink-2 space-y-3 pb-4 pl-[42px] text-sm print:hidden">
      <p>
        {t.habit.why(spot.film, spot.rounds, spot.agent, spot.p)} {age > spot.fades ? t.habit.old(age, spot.fades, spot.league) : t.habit.recent(spot.league)}
      </p>
      {lead && (
        <p className="text-ink">{t.habit.tell(ours, lead.site, lead.chance, spot.tell!.rounds, lead.usual, bold)}</p>
      )}
      {spot.second !== undefined && <Moment second={spot.second} />}
      {spot.shifts && <ByMoney spot={spot} forecast={forecast} />}
      {price && defending && (
        <p>
          <Cost price={price} into={t.cost.one(spot.what)} />
        </p>
      )}
      <section>
        <p className="text-ink font-semibold">{t.habit.rounds}</p>
        {fate.lost > 0 && <Losses fate={fate} ours={ours} />}
        <ul>
          {spot.tape.map((tape) => {
            const m = brief.film[tape.match]!
            const from = tape.from ?? 1
            const seen = [...tape.rounds].filter((c) => c === '1').length
            return (
              <li key={tape.match} className="mt-1.5">
                <span className="mb-0.5 flex justify-between gap-3">
                  <span>
                    {t.date(m.date)}: {versus(m.teams, tape.team)}
                  </span>
                  <span className="text-ink whitespace-nowrap tabular-nums">{t.habit.of(seen, asked(tape.rounds).length)}</span>
                </span>
                <NumberedSquares
                  rounds={tape.rounds}
                  from={from}
                  marked={(i) => tape.rounds[i] === '1' && !!tape.attack && lostIn(spot.family, tape.attack[i]!)}
                  title={(i) => t.habit.round(from + i, tape.rounds[i] === '1', tape.attack ? ending(tape.attack[i]!) : undefined)}
                />
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

function Losses({ fate, ours }: { fate: Fate; ours: boolean }) {
  const t = useLanguage().habit
  const nowhere = fate.parts.find((p) => !p.site)
  return (
    <p>
      {t.lost(fate.lost, fate.rounds, ours)} {nowhere && t.noSite(nowhere.rounds)}{' '}
      {t.noAdvice((text) => (
        <a href="#/proof" className="text-ink font-semibold underline">
          {text}
        </a>
      ))}
    </p>
  )
}

/** How a round ended for the attack: on which site, if it got onto one, and in capital letters when it won. */
const ending = (end: string) => ({ site: end.toUpperCase() === 'X' ? undefined : end.toUpperCase(), won: end === end.toUpperCase() })

function Moment({ second }: { second: number }) {
  const t = useLanguage().habit
  return <p>{second < -1 ? t.before(-second) : second < 1 ? t.atOnce : t.after(second)}</p>
}

/** Below this difference between the best and the worst kind of round, money is not worth a word. */
const MATTERS = 0.08

function ByMoney({ spot, forecast }: { spot: Habit['spot']; forecast: LiveForecast }) {
  const t = useLanguage()
  const chances = t.money.map((_, i) => inRoundsWith(i, spot, forecast).probability)
  if (Math.max(...chances) - Math.min(...chances) < MATTERS) return <p>{t.habit.anyMoney}</p>
  return (
    <dl className="text-ink flex gap-2">
      {t.money.map((m, i) => (
        <div key={m} className="bg-sky-soft flex-1 rounded-lg px-2.5 py-1.5">
          <dt className="text-ink-2 text-[13px]">{capital(m)}</dt>
          <dd className="text-base font-bold">{percent(chances[i]!)}</dd>
        </div>
      ))}
    </dl>
  )
}
