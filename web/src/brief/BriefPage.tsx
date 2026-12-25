import { use, useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { load } from '../data/load'
import type { Brief, Fixture, Index, MapBrief, MapSheet, Reel } from '../data/types'
import type { View } from '../data/view'
import { capital, count, percent } from '../data/words'
import { after, IN_ROUNDS, inRoundsWith, MONEY, PISTOL } from '../engine'
import { Segmented } from '../ui/Segmented'
import { dotsOf, EVERYTHING, sampleOf, type FilmFilter } from './film'
import { FilmPanel } from './FilmPanel'
import { HabitList, Legend, type Versus } from './HabitList'
import { borrowed, briefTitle, condition, filmTitle, unseen, watchFirst } from './headline'
import { FilmKey, Key } from './Key'
import { Header } from './Header'
import { Lineup } from './Lineup'
import { useMarks } from './live'
import { MapStage } from './MapStage'
import { hangsOn, habitsOf, isSure, lineupOf, numbered, roundsOf, SAFE_PICK, sheetsOf, stageOf, type Habit, type OnAgent } from './model'
import { MinorHabits } from './MinorHabits'
import { SetupCard, WorstEarly } from './SetupCard'
import { useOneSheet } from './paper'
import { costsOf, holds, setupsOf } from './setups'
import { Standard } from './Standard'
import { Timeline } from './Timeline'
import { pickKey, Tracker } from './Tracker'
import { watchList } from './watch'
import { WatchList } from './WatchList'

interface Props {
  index: Index
  maps: MapSheet[]
  view: View
  go: (v: View, replace?: boolean) => void
  printCopy?: boolean
  onCopyReady?: (key: string) => void
}

/** Whether the opening move, film turning into forecast, has been shown in this tab. */
let introduced = false

const ANY = 'any'
const noNavigation = (_view: View) => {}

export function BriefPage(props: Props) {
  const { index, maps, go, printCopy = false, onCopyReady } = props
  const view = printCopy ? { ...props.view, mode: 'again' as const, round: 0 } : props.view
  const teams = useMemo(() => new Map(index.teams.map((t) => [t.id, t])), [index])
  const fixture = view.match === 'next' ? undefined : use(load<Fixture>(`fixture/${view.match}.json`))
  const brief = fixture ? fixture.briefs.find((b) => b.team === view.team)! : use(load<Brief>(`upcoming/${view.team}.json`))
  const sheets = useMemo(() => sheetsOf(brief), [brief])
  const { map, side } = useMemo(() => stageOf(brief, view.map, view.side), [brief, view.map, view.side])
  /** The address of what is on screen, with nothing left open. */
  const here = { ...view, map: map.map, side }
  const sheet = maps.find((m) => m.id === map.map)!
  const team = teams.get(brief.team)!
  const before = fixture?.match.date
  /** How old film is counts from the match, or from the end of the data. */
  const day = before ?? index.teams.map((t) => t.last).toSorted().at(-1)!

  const habits = useMemo(() => habitsOf(brief, map, side), [brief, map, side])
  const rounds = useMemo(() => roundsOf(fixture, brief, map.map, side), [fixture, brief, map, side])
  const played = rounds.findIndex((r) => r.number === view.round) + 1
  const marks = useMarks(`${view.match}/${brief.team}/${map.map}/${side}`)
  /** Agents stay the same when the sides change. */
  const picks = useMarks(`${view.match}/${brief.team}/${map.map}`)
  const brought = useCallback(
    (what: OnAgent) => {
      if (!what.agent) return true
      if (fixture) return played ? what.actual !== undefined : undefined
      const said = picks.of(pickKey(what))[0]
      if (said !== '.') return said === '1'
      // What only this agent can do has been seen.
      return habits.some((h) => pickKey(h.spot) === pickKey(what) && marks.of(h.key).includes('1')) || undefined
    },
    [fixture, played, picks, habits, marks],
  )
  const [money, setMoney] = useState<number>()
  const forecasts = useMemo(() => {
    const spent = rounds.map((r) => r.money)
    // By hand, all we know about the money is that every half starts with a pistol round.
    const now = ({ key, spot }: Habit) => (fixture ? after(spot, spot.actual?.slice(0, played) ?? '', spent) : after(spot, marks.of(key), [PISTOL]))
    return new Map(habits.map((h) => [h.key, now(h)]))
  }, [habits, played, rounds, fixture, marks])
  const shown = useMemo(() => new Map(habits.map((h) => [h.key, inRoundsWith(money, h.spot, forecasts.get(h.key)!)])), [habits, forecasts, money])

  const sheetOfPaper = useOneSheet()
  const { reel, loaded: reelLoaded } = useReel(brief.team, map.map)
  const [mapReady, setMapReady] = useState(false)
  const onMapSized = useCallback(() => setMapReady(true), [])
  const [printAll, setPrintAll] = useState(false)
  const [readyCopies, setReadyCopies] = useState<Set<string>>(() => new Set())
  const printStarted = useRef(false)
  const copyReady = useCallback((key: string) => {
    setReadyCopies((ready) => (ready.has(key) ? ready : new Set(ready).add(key)))
  }, [])
  const startPrintAll = () => {
    printStarted.current = false
    setReadyCopies(new Set())
    setPrintAll(true)
  }
  useEffect(() => {
    if (printCopy || !printAll || sheets.length < 2 || readyCopies.size < sheets.length || printStarted.current) return
    printStarted.current = true
    window.print()
  }, [printCopy, printAll, sheets.length, readyCopies])
  useEffect(() => {
    if (!printCopy || !mapReady || !reelLoaded) return
    onCopyReady?.(`${map.map}/${side}`)
  }, [printCopy, mapReady, reelLoaded, onCopyReady, map.map, side])
  useEffect(() => {
    if (printCopy) return
    const finish = () => {
      printStarted.current = false
      setPrintAll(false)
      setReadyCopies(new Set())
    }
    window.addEventListener('afterprint', finish)
    return () => window.removeEventListener('afterprint', finish)
  }, [printCopy])
  const [filter, setFilter] = useState<FilmFilter>(EVERYTHING)
  const [spotlight, setSpotlight] = useState<{ player: string; what: string }>()
  const [active, setActive] = useState<readonly string[]>([])
  const onActive = useCallback((...keys: string[]) => setActive(keys), [])
  const [open, setOpen] = useState<string | null>(null)
  const intro = useIntro(!printCopy && view.mode === 'again' && view.round === 0, reel !== undefined)
  const gathered = view.mode === 'again' && !intro
  const dots = useMemo(() => (reel ? dotsOf(reel, side, view.mode === 'did' ? filter : EVERYTHING, habits, before) : []), [reel, side, view.mode, filter, habits, before])

  const off = useMemo(() => new Set(habits.filter((h) => brought(h.spot) === false).map((h) => h.key)), [habits, brought])
  const setups = useMemo(() => (side === 'defense' ? setupsOf(brief, map, played, brought) : []), [brief, map, side, played, brought])
  const costs = useMemo(() => costsOf(setups), [setups])
  const happened = useMemo(() => new Set(played ? habits.filter((h) => h.spot.actual?.[played - 1] === '1').map((h) => h.key) : []), [habits, played])
  const lineup = useMemo(() => lineupOf(brief, map, side), [brief, map, side])
  const doubts = useMemo(() => {
    const priced = side === 'defense' ? setupsOf(brief, map, 0, () => undefined).filter((s) => s.pick < SAFE_PICK && s.price && holds(s.price)) : []
    return [...new Map([...hangsOn(habits.filter((h) => h.kind === 'own')), ...priced].map((d) => [pickKey(d), d])).values()]
  }, [brief, map, side, habits])

  const own = habits.filter((h) => h.kind === 'own')
  const on = own.filter((h) => !off.has(h.key))
  const sure = own.filter(isSure)
  const lean = own.filter((h) => !isSure(h))
  const defaults = own.length || !map[side].defaults?.length ? undefined : map[side].defaults
  const whole = index.scores.find((s) => s.match === view.match && s.team === brief.team)
  const ours = index.home.includes(brief.team)
  const onFilm = dots.reduce((n, d) => n + d.n, 0)
  const elsewhere = map.played ? undefined : borrowed(own, index.names)
  const player = filter.player && reel?.players.find((p) => p.id === filter.player)?.name
  const price = useRef<HTMLElement>(null)
  const { clips, of } = useMemo(() => watchList(habits.filter((h) => h.kind === 'own' && !off.has(h.key)), brief.film, day), [habits, off, brief, day])
  const evening = { rounds: clips.length, seconds: clips.reduce((sum, c) => sum + c.seconds, 0) }
  const allFilm = reel && !clips.some((c) => c.team) ? sampleOf(reel, side, EVERYTHING, before) : undefined
  const watch = useRef<HTMLElement>(null)
  const versus: Versus = (ids, other) => `${other ? `${index.names[other]} ` : ''}v ${index.names[ids.find((id) => id !== (other ?? brief.team))!]}`
  /** Nothing newer is known about one of our own teams. */
  const latest = fixture && index.home.find((id) => index.fixtures.findLast((f) => f.teams.includes(id))?.id === fixture.match.id)
  const to = (part: Partial<View>) => {
    setOpen(null)
    setSpotlight(undefined)
    setFilter(EVERYTHING)
    setMoney(undefined)
    go({ ...here, round: 0, ...part })
  }
  /** By the number on the screen, which moves with the match and with the kind of round. */
  const likely = on.filter((h) => shown.get(h.key)!.probability >= 0.5)
  const doubt = likely.filter((h) => brought(h.spot) === undefined)
  const begun = played > 0 || marks.any
  const list = (some: Habit[]) => (
    <HabitList
      habits={some}
      off={off}
      brought={brought}
      brief={brief}
      map={map}
      day={day}
      versus={versus}
      forecasts={forecasts}
      shown={shown}
      money={money}
      active={active}
      onActive={onActive}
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
    <>
    <div className={`flex min-h-full flex-col lg:h-full lg:flex-row print:h-auto print:flex-row ${printAll && !printCopy ? 'print:hidden' : ''}`}>
      <main className="bg-sky relative flex flex-col lg:min-w-0 lg:flex-1 print:w-[44%] print:bg-transparent">
        <Header index={index} teams={teams} view={here} fixture={fixture} brief={brief} onChange={to} onPrintAll={printCopy ? undefined : startPrintAll} />
        <div className="relative min-h-[78vw] flex-1 sm:min-h-[560px] lg:min-h-0 print:h-[158mm] print:min-h-0 print:flex-none">
          <div className="absolute inset-x-3 inset-y-2 lg:inset-x-6 print:inset-0">
            <MapStage
              sheet={sheet}
              habits={habits}
              off={off}
              forecasts={shown}
              dots={dots}
              gathered={gathered}
              heat={view.mode === 'did' && filter.layer === 'operator'}
              spotlight={view.mode === 'did' ? spotlight : undefined}
              active={active.length || !open ? active : [open]}
              onActive={onActive}
              costs={costs}
              happened={happened}
              round={played}
              defaults={defaults}
              onSized={printCopy ? onMapSized : undefined}
            />
          </div>
          {view.mode === 'again' && <Key numbers={on.length > 0} plants={habits.some((h) => h.kind === 'plant')} aims={on.some((h) => h.spot.aim !== undefined)} />}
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
          {!fixture && own.length > 0 && view.mode === 'again' && (
            <Tracker
              key={`${map.map}/${side}`}
              habits={on}
              forecasts={shown}
              marks={marks}
              doubts={doubts}
              picks={picks}
              ours={ours}
              onActive={onActive}
            />
          )}
          {/* The film has no rounds to walk through. The room stays, so that neither the map nor the switch above jumps. */}
          {(fixture ?? own.length > 0) && view.mode === 'did' && <div className="hidden h-[94px] lg:block" />}
        </div>
      </main>

      <aside ref={sheetOfPaper} className="bg-cloud w-full px-5 py-5 lg:w-[clamp(430px,37vw,620px)] lg:overflow-y-auto lg:px-7 lg:py-6 print:w-[56%] print:columns-2 print:gap-x-8 print:overflow-visible print:py-0 print:pr-0 print:[zoom:var(--print,0.66)]">
        {view.mode === 'did' ? (
          <>
            <Title>{map.played ? filmTitle(filter.layer, onFilm, player || team.name, side, sheet.name) : briefTitle({ own: [], sure: [], doubt: [], team: team.name, ours, seen: false, side, map: sheet.name })}</Title>
            {map.played === 0 && (
              <p className="mt-3 max-w-prose">
                {unseen(team.name, sheet.name)} {elsewhere && `The forecast comes from film of ${elsewhere}.`}
              </p>
            )}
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
            <Title>
              {briefTitle({
                own: on, sure: likely, doubt, off: own.length - on.length, team: team.name, ours, seen: map.played > 0, side, map: sheet.name,
                kind: money === undefined ? undefined : IN_ROUNDS[money],
              })}
            </Title>
            <Basis condition={condition(likely, doubt)} onFilm={onFilm} onShow={() => show('did')} />
            {elsewhere && (
              <p className="mt-1.5 text-[15px]">
                {unseen(team.name, sheet.name)} This is film of {elsewhere}.
              </p>
            )}
            <WorstEarly setups={setups} sheet={sheet} onWhy={() => bring(price)} />
            {clips.length > 0 && (
              <p className="mt-1.5 text-[15px] print:hidden">
                {watchFirst(evening, allFilm, ours)}{' '}
                <button type="button" onClick={() => bring(watch)} className="font-semibold underline">
                  Show {clips.length === 1 ? 'it' : 'them'}
                </button>
              </p>
            )}
            {own.length ? (
              <>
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
                  <div className="mt-5 flex break-after-avoid flex-wrap items-baseline gap-x-2">
                    <h2 className="text-xl font-extrabold">Worth a look</h2>
                    <p className="text-ink-2 text-sm">
                      {begun ? 'under 50% the evening before' : money === undefined ? `less than half the time, but clearly ${ours ? 'our' : 'their'} own` : 'under 50% over all kinds of rounds'}
                    </p>
                  </div>
                )}
                {lean.length > 0 && <div className="mt-1">{list(lean)}</div>}
                <WatchList clips={clips} of={of} forecasts={shown} versus={versus} ours={ours} onActive={onActive} at={watch} />
              </>
            ) : (
              <Silence brief={brief} map={map} name={sheet.name} team={team.name} ours={ours} spots={habits.length} onChange={to} />
            )}
            {defaults && <Standard rows={defaults} map={sheet.name} />}
            <MinorHabits habits={habits.filter((h) => !off.has(h.key))} forecasts={shown} onActive={onActive} />
            <SetupCard setups={setups} sheet={sheet} trial={index.trial} at={price} />
            <Lineup rows={lineup} sheet={sheet} defending={side === 'defense'} />
            <p className="text-ink-2 border-line mt-7 break-inside-avoid border-t pt-4 text-[13px]">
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
    {!printCopy && printAll && (
      <div aria-hidden="true" inert className="fixed top-0 -left-[200vw] w-screen print:static print:w-full">
        {sheets.map(({ map: printMap, side: printSide }) => {
          const key = `${printMap.map}/${printSide}`
          return (
            <div key={key} className="h-screen w-screen shrink-0 print:h-auto print:w-full print:break-after-page last:print:break-after-auto">
              <BriefPage
                index={index}
                maps={maps}
                view={{ ...here, map: printMap.map, side: printSide, mode: 'again', round: 0 }}
                go={noNavigation}
                printCopy
                onCopyReady={copyReady}
              />
            </div>
          )
        })}
      </div>
    )}
    </>
  )
}

const bring = (section: RefObject<HTMLElement | null>) => section.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })

function Title({ children }: { children: string }) {
  return <h1 className="text-[clamp(26px,2.3vw,38px)] leading-[1.05] font-extrabold text-balance font-stretch-[110%] [column-span:all] print:mb-3">{children}</h1>
}

/** What the headline hangs on, and what it was taken from. */
function Basis({ condition, onFilm, onShow }: { condition?: string; onFilm: number; onShow: () => void }) {
  return (
    <p className="mt-2 text-[15px]">
      {condition && <b className="font-bold">{condition} </b>}
      {onFilm > 0 && (
        <span className="text-ink-2 print:hidden">
          From {count(onFilm, 'use')} of utility on film.{' '}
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
function useReel(team: string, map: string): { reel?: Reel; loaded: boolean } {
  const [state, setState] = useState<{ team: string; map: string; reel?: Reel }>()
  useEffect(() => {
    let current = true
    load<Reel>(`reel/${team}/${map}.json`).then(
      (reel) => current && setState({ team, map, reel }),
      () => current && setState({ team, map }),
    )
    return () => {
      current = false
    }
  }, [team, map])
  const current = state?.team === team && state.map === map
  const reel = current && state.reel?.team === team && state.reel.map === map ? state.reel : undefined
  return { reel, loaded: current }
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
