import { use, useEffect, useMemo, useState } from 'react'
import { load } from '../data/load'
import type { Brief, Fixture, Index, MapBrief, MapSheet, Reel, Side } from '../data/types'
import type { View } from '../data/view'
import { capital, count, percent } from '../data/words'
import { after, inRoundsWith, MONEY, PISTOL } from '../engine'
import { Segmented } from '../ui/Segmented'
import { dotsOf, EVERYTHING, type FilmFilter, type Layer } from './film'
import { FilmPanel } from './FilmPanel'
import { HabitList, Legend } from './HabitList'
import { FilmKey, Key } from './Key'
import { Header } from './Header'
import { Lineup } from './Lineup'
import { useMarks } from './live'
import { MapStage } from './MapStage'
import { habitsOf, hangsOn, isSure, lineupOf, numbered, roundsOf, stageOf, type Habit } from './model'
import { MinorHabits } from './MinorHabits'
import { SetupCard } from './SetupCard'
import { useOneSheet } from './paper'
import { costsOf, setupsOf } from './setups'
import { Standard } from './Standard'
import { Timeline } from './Timeline'

interface Props {
  index: Index
  maps: MapSheet[]
  view: View
  go: (v: View, replace?: boolean) => void
}

/** Whether the opening move, film turning into forecast, has been shown in this tab. */
let introduced = false

const ANY = 'any'

export function BriefPage({ index, maps, view, go }: Props) {
  const teams = useMemo(() => new Map(index.teams.map((t) => [t.id, t])), [index])
  const fixture = view.match === 'next' ? undefined : use(load<Fixture>(`fixture/${view.match}.json`))
  const brief = fixture ? fixture.briefs.find((b) => b.team === view.team)! : use(load<Brief>(`upcoming/${view.team}.json`))
  const { map, side } = useMemo(() => stageOf(brief, view.map, view.side), [brief, view.map, view.side])
  /** The address of what is on screen, with nothing left open. */
  const here = { ...view, map: map.map, side }
  const sheet = maps.find((m) => m.id === map.map)!
  const team = teams.get(brief.team)!
  const before = fixture?.match.date

  const habits = useMemo(() => habitsOf(brief, map, side), [brief, map, side])
  const rounds = useMemo(() => roundsOf(fixture, brief, map.map, side), [fixture, brief, map, side])
  const played = rounds.findIndex((r) => r.number === view.round) + 1
  const marks = useMarks(`${view.match}/${brief.team}/${map.map}/${side}`)
  const [money, setMoney] = useState<number>()
  const forecasts = useMemo(() => {
    const spent = rounds.map((r) => r.money)
    // By hand, all we know about the money is that every half starts with a pistol round.
    const now = ({ key, spot }: Habit) => (fixture ? after(spot, spot.actual?.slice(0, played) ?? '', spent) : after(spot, marks.of(key), [PISTOL]))
    return new Map(habits.map((h) => [h.key, now(h)]))
  }, [habits, played, rounds, fixture, marks])
  const shown = useMemo(() => new Map(habits.map((h) => [h.key, inRoundsWith(money, h.spot, forecasts.get(h.key)!)])), [habits, forecasts, money])

  const sheetOfPaper = useOneSheet()
  const reel = useReel(brief.team, map.map)
  const [filter, setFilter] = useState<FilmFilter>(EVERYTHING)
  const [spotlight, setSpotlight] = useState<{ player: string; what: string }>()
  const [active, setActive] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const intro = useIntro(view.mode === 'again' && view.round === 0, reel !== undefined)
  const gathered = view.mode === 'again' && !intro
  const dots = useMemo(() => (reel ? dotsOf(reel, side, view.mode === 'did' ? filter : EVERYTHING, habits, before) : []), [reel, side, view.mode, filter, habits, before])

  const setups = useMemo(() => (side === 'defense' ? setupsOf(brief, map, played) : []), [brief, map, side, played])
  const costs = useMemo(() => costsOf(setups), [setups])
  const happened = useMemo(() => new Set(played ? habits.filter((h) => h.spot.actual?.[played - 1] === '1').map((h) => h.key) : []), [habits, played])
  const lineup = useMemo(() => lineupOf(brief, map, side), [brief, map, side])

  const own = habits.filter((h) => h.kind === 'own')
  const sure = own.filter(isSure)
  const lean = own.filter((h) => !isSure(h))
  const defaults = own.length || !map[side].defaults?.length ? undefined : map[side].defaults
  const whole = index.scores.find((s) => s.match === view.match && s.team === brief.team)
  const ours = index.home.includes(brief.team)
  const onFilm = dots.reduce((n, d) => n + d.n, 0)
  /** Nothing newer is known about one of our own teams. */
  const latest = fixture && index.home.find((id) => index.fixtures.findLast((f) => f.teams.includes(id))?.id === fixture.match.id)
  const to = (part: Partial<View>) => {
    setOpen(null)
    setSpotlight(undefined)
    setFilter(EVERYTHING)
    setMoney(undefined)
    go({ ...here, round: 0, ...part })
  }
  const list = (some: Habit[]) => (
    <HabitList
      habits={some}
      brief={brief}
      map={map}
      names={index.names}
      forecasts={forecasts}
      shown={shown}
      money={money}
      active={active}
      onActive={setActive}
      open={open}
      onOpen={setOpen}
      played={played}
      total={rounds.length}
      marks={fixture ? undefined : marks}
      ours={ours}
      sites={sheet.sites.map((s) => s.label)}
    />
  )
  const show = (mode: View['mode']) => {
    setSpotlight(undefined)
    go({ ...here, mode })
  }

  return (
    <div className="flex min-h-full flex-col lg:h-full lg:flex-row print:h-auto print:flex-row">
      <main className="bg-sky relative flex flex-col lg:min-w-0 lg:flex-1 print:w-[52%] print:bg-transparent">
        <Header index={index} teams={teams} view={here} fixture={fixture} brief={brief} onChange={to} />
        <div className="relative min-h-[78vw] flex-1 sm:min-h-[560px] lg:min-h-0 print:h-[158mm] print:min-h-0 print:flex-none">
          <div className="absolute inset-x-3 inset-y-2 lg:inset-x-6 print:inset-0">
            <MapStage
              sheet={sheet}
              habits={habits}
              forecasts={shown}
              dots={dots}
              gathered={gathered}
              heat={view.mode === 'did' && filter.layer === 'operator'}
              spotlight={view.mode === 'did' ? spotlight : undefined}
              active={active ?? open}
              onActive={setActive}
              costs={costs}
              happened={happened}
              round={played}
              defaults={defaults}
            />
          </div>
          {view.mode === 'again' && <Key numbers={own.length > 0} plants={habits.some((h) => h.kind === 'plant')} aims={own.some((h) => h.spot.aim !== undefined)} />}
          {view.mode === 'did' && <FilmKey layer={filter.layer} />}
        </div>
        <div className="flex flex-col gap-3 p-3 lg:px-6 lg:pb-5 print:hidden">
          <div className="flex justify-center">
            <Segmented<View['mode']>
              label="What to show"
              onSky
              size="big"
              value={view.mode}
              onChange={show}
              options={[
                { value: 'did', label: `What ${ours ? 'we' : 'they'} did` },
                { value: 'again', label: `What ${ours ? 'we' : 'they'}’ll do again` },
              ]}
            />
          </div>
          {fixture && view.mode === 'again' && (
            <Timeline
              rounds={rounds}
              round={played}
              onRound={(i) => go({ ...here, round: rounds[i - 1]?.number ?? 0 }, true)}
              habits={habits}
              sheet={sheet}
              team={team.name}
              attacking={side === 'attack'}
              whole={whole}
              latest={latest && index.names[latest]}
            />
          )}
          {/* The film has no rounds to replay. The room stays, so that neither the map nor the switch above jumps. */}
          {fixture && view.mode === 'did' && <div className="hidden h-[94px] lg:block" />}
        </div>
      </main>

      <aside ref={sheetOfPaper} className="bg-cloud w-full px-5 py-5 lg:w-[clamp(430px,37vw,620px)] lg:overflow-y-auto lg:px-7 lg:py-6 print:w-[48%] print:overflow-visible print:py-0 print:pr-0 print:[zoom:var(--print,0.66)]">
        {view.mode === 'did' ? (
          <>
            <Title text={map.played ? filmTitle(filter.layer, onFilm, team.name) : `No film of ${team.name}`} side={side} map={sheet.name} />
            {map.played === 0 && <p className="mt-3 max-w-prose">{unseen(team.name, sheet.name)}</p>}
            {reel && map.played > 0 && (
              <FilmPanel
                reel={reel}
                side={side}
                before={before}
                filmSays={index.filmSays}
                lineup={lineup}
                filter={filter}
                onFilter={setFilter}
                dots={dots}
                spotlight={spotlight}
                onSpotlight={setSpotlight}
              />
            )}
          </>
        ) : (
          <>
            <Title text={briefTitle(sure.length, lean.length, team.name, ours, map.played > 0)} side={side} map={sheet.name} />
            <Basis habits={played ? [] : sure} onFilm={onFilm} onShow={() => show('did')} />
            {own.length ? (
              <>
                {!fixture && (
                  <p className="text-ink-2 mt-2 text-sm print:hidden">
                    Match on? After a round, tap its square under each habit: once if you saw it, twice if not. The forecast follows.{' '}
                    {marks.any && (
                      <button type="button" onClick={marks.clear} className="text-ink font-semibold underline">
                        Clear all squares
                      </button>
                    )}
                  </p>
                )}
                <div className="mt-3 print:hidden">
                  <Segmented
                    label="Kind of round"
                    size="small"
                    value={money === undefined ? ANY : String(money)}
                    onChange={(m) => setMoney(m === ANY ? undefined : Number(m))}
                    options={[{ value: ANY, label: 'Any round' }, ...MONEY.map((m, i) => ({ value: String(i), label: capital(m) }))]}
                  />
                </div>
                <Legend />
                {sure.length > 0 && <div className="mt-1">{list(sure)}</div>}
                {sure.length > 0 && lean.length > 0 && (
                  <div className="mt-5 flex flex-wrap items-baseline gap-x-2">
                    <h2 className="text-xl font-extrabold">Worth a look</h2>
                    <p className="text-ink-2 text-sm">less than half the time, but clearly {ours ? 'our' : 'their'} own</p>
                  </div>
                )}
                {lean.length > 0 && <div className="mt-1">{list(lean)}</div>}
              </>
            ) : (
              <Silence brief={brief} map={map} name={sheet.name} team={team.name} ours={ours} spots={habits.length} onChange={to} />
            )}
            {defaults && <Standard rows={defaults} map={sheet.name} />}
            <MinorHabits habits={habits} forecasts={shown} onActive={setActive} />
            <SetupCard setups={setups} sheet={sheet} />
            <Lineup rows={lineup} sheet={sheet} defending={side === 'defense'} />
            <p className="text-ink-2 border-line mt-7 border-t pt-4 text-[13px]">
              {index.words.map((w) => `${capital(w.word.toLowerCase())}: said ${percent(w.said)}, came true ${percent(w.was)}`).join('. ')}. Graded on{' '}
              {index.words.reduce((n, w) => n + w.habits, 0).toLocaleString('en')} habits.{' '}
              <a href="#/proof" className="text-ink font-semibold underline print:hidden">
                See all the proof
              </a>
            </p>
          </>
        )}
      </aside>
    </div>
  )
}

const things = (n: number) => count(n, 'thing')
const unseen = (team: string, map: string) => `The data has no earlier match of ${team} on ${map}.`

/** Says how much there is on film. */
function filmTitle(layer: Layer, n: number, team: string): string {
  if (layer === 'operator') return `Where ${team} held the Operator`
  return layer === 'kills' ? `Where ${team} got ${count(n, 'kill')}` : `${things(n)} ${team} did`
}

/** Says how much of it will come back. Only what we expect in most rounds counts as "again". */
function briefTitle(sure: number, lean: number, team: string, ours: boolean, seen: boolean): string {
  if (sure) return `${things(sure)} ${team} ${ours ? 'gives away' : 'will do again'}`
  if (lean) return `${things(lean)} worth a look: ${team}`
  return seen ? `Nothing sets ${team} apart` : `No film of ${team}`
}

function Title({ text, side, map }: { text: string; side: Side; map: string }) {
  return (
    <h1 className="text-[clamp(26px,2.3vw,38px)] leading-[1.05] font-extrabold text-balance font-stretch-[110%]">
      {text} {side === 'defense' ? 'defending' : 'attacking'} on {map}
    </h1>
  )
}

const all = new Intl.ListFormat('en')

/** What the headline hangs on, and what it was taken from. */
function Basis({ habits, onFilm, onShow }: { habits: Habit[]; onFilm: number; onShow: () => void }) {
  const agents = hangsOn(habits)
  return (
    <p className="mt-2 text-[15px]">
      {agents.length > 0 && <b className="font-bold">If {all.format(agents.map((a, i) => `${a.who} ${i ? '' : 'picks '}${a.agent} (${percent(a.pick)})`))}. </b>}
      {onFilm > 0 && (
        <span className="text-ink-2 print:hidden">
          From {things(onFilm)} on film.{' '}
          <button type="button" onClick={onShow} className="text-ink font-semibold underline">
            See them all, with filters
          </button>
        </span>
      )}
    </p>
  )
}

interface SilenceProps {
  brief: Brief
  map: MapBrief
  name: string
  team: string
  ours: boolean
  /** Lines further down the page, which can come from matches for other teams. */
  spots: number
  onChange: (part: Partial<View>) => void
}

/** Most of what a team does is what every team does. Then we say so, and where there is more. */
function Silence({ brief, map, name, team, ours, spots, onChange }: SilenceProps) {
  const best = stageOf(brief)
  const more = numbered(best.map, best.side)
  return (
    <>
      <p className="mt-3 max-w-prose">
        {map.played
          ? `${count(map.played, 'earlier match', 'earlier matches')} on ${name}, and nothing in them that ${ours ? 'an opponent could count on' : `sets ${team} apart. Prepare for the average team and spend the hour elsewhere`}.`
          : `${unseen(team, name)}${spots ? ' What follows is film of their players with other teams.' : ''}`}
      </p>
      {more > 0 && (
        <button type="button" onClick={() => onChange({ map: best.map.map, side: best.side })} className="mt-2 font-semibold underline print:hidden">
          Most to say: {capital(best.map.map)}, {best.side === 'defense' ? 'defending' : 'attacking'} ({count(more, 'habit')})
        </button>
      )}
    </>
  )
}

/** The film loads after the brief, because the brief is what you came for. */
function useReel(team: string, map: string): Reel | undefined {
  const [reel, setReel] = useState<Reel>()
  useEffect(() => {
    let current = true
    load<Reel>(`reel/${team}/${map}.json`).then((r) => current && setReel(r), () => current && setReel(undefined))
    return () => {
      current = false
    }
  }, [team, map])
  return reel?.team === team && reel.map === map ? reel : undefined
}

/** Shows the film for a moment before the first forecast, once per visit. */
function useIntro(wanted: boolean, ready: boolean): boolean {
  const [on, setOn] = useState(wanted && !introduced)
  useEffect(() => {
    if (!on) return
    if (!wanted) {
      setOn(false)
      return
    }
    if (!ready) return
    const timer = setTimeout(() => {
      introduced = true
      setOn(false)
    }, 1400)
    return () => clearTimeout(timer)
  }, [on, wanted, ready])
  return on
}
