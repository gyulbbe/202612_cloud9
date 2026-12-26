import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { load, useBrief } from '../data/load'
import type { Brief, Index, MapBrief, MapSheet, Reel } from '../data/types'
import type { View } from '../data/view'
import { capital } from '../data/words'
import { after, inRoundsWith, PISTOL } from '../engine'
import { useLanguage } from '../language/Languages'
import { Segmented } from '../ui/Segmented'
import { dotsOf, EVERYTHING, sampleOf, type FilmFilter } from './film'
import { FilmPanel } from './FilmPanel'
import { HabitList, Legend, type Versus } from './HabitList'
import { borrowed, briefTitle, condition, filmTitle, watchFirst } from './headline'
import { FilmKey, Key } from './Key'
import { Header } from './Header'
import { Lineup } from './Lineup'
import { useMarks } from './live'
import { MapStage } from './MapStage'
import { hangsOn, habitsOf, isSure, knownRounds, lineupOf, numbered, roundsOf, SAFE_PICK, stageOf, type Habit, type OnAgent } from './model'
import { MinorHabits } from './MinorHabits'
import { SetupCard, WorstEarly } from './SetupCard'
import { useOneSheet } from './paper'
import { costsOf, holds, setupsOf } from './setups'
import { Standard } from './Standard'
import { Terms } from './Terms'
import { Timeline } from './Timeline'
import { Rehearse } from './Rehearse'
import { pickKey, Tracker } from './Tracker'
import { watchList } from './watch'
import { WatchList } from './WatchList'

interface Props {
  index: Index
  maps: MapSheet[]
  view: View
  go: (v: View, replace?: boolean) => void
  onPrintAll: () => void
  /** A sheet of paper shows the evening before, whatever a coach has tapped in since. */
  paper?: boolean
}

/** Whether the opening move, film turning into forecast, has been shown in this tab. */
let introduced = false

const ANY = 'any'

export function BriefPage({ index, maps, view, go, onPrintAll, paper = false }: Props) {
  const t = useLanguage()
  const teams = useMemo(() => new Map(index.teams.map((team) => [team.id, team])), [index])
  const { fixture, brief } = useBrief(view)
  const { map, side } = useMemo(() => stageOf(brief, view.map, view.side), [brief, view.map, view.side])
  /** The address of what is on screen, with nothing left open. */
  const here = { ...view, map: map.map, side }
  const sheet = maps.find((m) => m.id === map.map)!
  const team = teams.get(brief.team)!
  const before = fixture?.match.date
  /** How old film is counts from the match, or from the end of the data. */
  const day = before ?? index.teams.map(({ last }) => last).toSorted().at(-1)!

  const habits = useMemo(() => habitsOf(brief, map, side), [brief, map, side])
  const rounds = useMemo(() => roundsOf(fixture, brief, map.map, side), [fixture, brief, map, side])
  const played = rounds.findIndex((r) => r.number === view.round) + 1
  const place = paper ? 'paper' : `${view.match}/${brief.team}/${map.map}`
  const marks = useMarks(`${place}/${side}`)
  /** Agents stay the same when the sides change. */
  const picks = useMarks(place)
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
  const reel = useReel(brief.team, map.map)
  const [filter, setFilter] = useState<FilmFilter>(EVERYTHING)
  const [spotlight, setSpotlight] = useState<{ player: string; what: string }>()
  const [active, setActive] = useState<readonly string[]>([])
  const onActive = useCallback((...keys: string[]) => setActive(keys), [])
  const [open, setOpen] = useState<string | null>(null)
  const intro = useIntro(!paper && view.mode === 'again' && view.round === 0 && reel !== null, reel !== undefined)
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
  const terms = useRef<HTMLDetailsElement>(null)
  const versus: Versus = (ids, other) => t.versus(index.names[ids.find((id) => id !== (other ?? brief.team))!]!, other && index.names[other])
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
      total={knownRounds(played, rounds.length)}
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
      <main className="bg-sky relative flex flex-col lg:min-w-0 lg:flex-1 print:w-[44%] print:bg-transparent">
        <Header index={index} teams={teams} view={here} fixture={fixture} brief={brief} onChange={to} onPrintAll={onPrintAll} />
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
            />
          </div>
          {view.mode === 'again' && <Key numbers={on.length > 0} plants={habits.some((h) => h.kind === 'plant')} aims={on.some((h) => h.spot.aim !== undefined)} />}
          {view.mode === 'did' && <FilmKey layer={filter.layer} />}
        </div>
        <div className="flex flex-col gap-3 p-3 lg:px-6 lg:pb-5 print:hidden">
          <div className="flex justify-center">
            <Segmented<View['mode']>
              label={t.brief.show}
              onSky
              size="big"
              value={view.mode}
              onChange={show}
              options={[
                { value: 'did', label: t.brief.did(ours) },
                { value: 'again', label: t.brief.again(ours) },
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
              key={`${place}/${side}`}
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
            <Title>
              {map.played
                ? filmTitle(t, filter.layer, reel ? onFilm : undefined, player || team.name, side, map.map)
                : briefTitle(t, { own: [], sure: [], doubt: [], team: team.name, ours, seen: false, side, map: map.map })}
            </Title>
            {map.played === 0 && (
              <p className="mt-3 max-w-prose">
                {t.brief.unseen(team.name, map.map)} {elsewhere && t.brief.fromOtherFilm(elsewhere)}
              </p>
            )}
            {reel === null && <p className="mt-3">{t.brief.noReel}</p>}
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
              {briefTitle(t, { own: on, sure: likely, doubt, off: own.length - on.length, team: team.name, ours, seen: map.played > 0, side, map: map.map, money })}
            </Title>
            <Basis
              condition={condition(t, likely, doubt)}
              onFilm={onFilm}
              onShow={() => show('did')}
              onTerms={() => {
                terms.current!.open = true
                // Whoever reads with the keyboard or the ears has to arrive there as well.
                terms.current!.querySelector('summary')!.focus({ preventScroll: true })
                bring(terms)
              }}
            />
            {elsewhere && (
              <p className="mt-1.5 text-[15px]">
                {t.brief.unseen(team.name, map.map)} {t.brief.otherFilm(elsewhere)}
              </p>
            )}
            <Rehearse index={index} map={map.map} side={side} name={map[side].rehearsal} />
            <WorstEarly setups={setups} sheet={sheet} onWhy={() => bring(price)} />
            {clips.length > 0 && (
              <p className="mt-1.5 text-[15px] print:hidden">
                {watchFirst(t, evening, allFilm, ours)}{' '}
                <button type="button" onClick={() => bring(watch)} className="font-semibold underline">
                  {t.brief.showClips(clips.length)}
                </button>
              </p>
            )}
            {own.length ? (
              <>
                <div className="mt-3 print:hidden">
                  <Segmented
                    label={t.brief.kindOfRound}
                    size="small"
                    value={money === undefined ? ANY : String(money)}
                    onChange={(m) => setMoney(m === ANY ? undefined : Number(m))}
                    options={[{ value: ANY, label: t.brief.anyRound }, ...t.money.map((m, i) => ({ value: String(i), label: capital(m) }))]}
                  />
                </div>
                <Legend />
                {sure.length > 0 && <div className="mt-1">{list(sure)}</div>}
                {sure.length > 0 && lean.length > 0 && (
                  <div className="mt-5 flex break-after-avoid flex-wrap items-baseline gap-x-2">
                    <h2 className="text-xl font-extrabold">{t.brief.look}</h2>
                    <p className="text-ink-2 text-sm">{begun ? t.brief.lookBegun : money === undefined ? t.brief.lookWhy(ours) : t.brief.lookMoney}</p>
                  </div>
                )}
                {lean.length > 0 && <div className="mt-1">{list(lean)}</div>}
                <WatchList clips={clips} of={of} forecasts={shown} versus={versus} ours={ours} onActive={onActive} at={watch} />
              </>
            ) : (
              <Silence brief={brief} map={map} team={team.name} ours={ours} spots={habits.length} onChange={to} />
            )}
            {defaults && <Standard rows={defaults} map={map.map} />}
            <MinorHabits habits={habits.filter((h) => !off.has(h.key))} forecasts={shown} onActive={onActive} />
            <SetupCard setups={setups} sheet={sheet} trial={index.trial} at={price} />
            <Lineup rows={lineup} sheet={sheet} defending={side === 'defense'} />
            <p className="text-ink-2 border-line mt-7 break-inside-avoid border-t pt-4 text-[13px]">
              {t.brief.graded(
                index.words,
                index.words.reduce((n, w) => n + w.habits, 0),
              )}{' '}
              <a href="#/proof" className="text-ink font-semibold underline print:hidden">
                {t.brief.proof}
              </a>
            </p>
          </>
        )}
        <Terms at={terms} />
        <p className="text-ink-2 mt-3 text-[13px] print:hidden">{t.page.country}</p>
      </aside>
    </div>
  )
}

const bring = (section: RefObject<HTMLElement | null>) => section.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })

function Title({ children }: { children: string }) {
  return <h1 className="text-[clamp(26px,2.3vw,38px)] leading-[1.05] font-extrabold text-balance font-stretch-[110%] [column-span:all] ko:leading-[1.25] ko:tracking-tight print:mb-3">{children}</h1>
}

interface BasisProps {
  condition?: string
  onFilm: number
  onShow: () => void
  onTerms: () => void
}

/** What the headline hangs on, what it was taken from, and what its words mean. */
function Basis({ condition, onFilm, onShow, onTerms }: BasisProps) {
  const t = useLanguage().brief
  const link = 'text-ink font-semibold whitespace-nowrap underline'
  return (
    <p className="mt-2 text-[15px]">
      {condition && <b className="font-bold">{condition} </b>}
      <span className="text-ink-2 print:hidden">
        {onFilm > 0 && (
          <>
            {t.from(onFilm)}{' '}
            <button type="button" onClick={onShow} className={`${link} mr-1.5`}>
              {t.seeAll}
            </button>{' '}
          </>
        )}
        <button type="button" onClick={onTerms} className={link}>
          {t.terms.title}
        </button>
      </span>
    </p>
  )
}

interface SilenceProps {
  brief: Brief
  map: MapBrief
  team: string
  ours: boolean
  /** Lines further down the page, which can come from matches for other teams. */
  spots: number
  onChange: (part: Partial<View>) => void
}

/** Most of what a team does is what every team does. Then we say so, and where there is more. */
function Silence({ brief, map, team, ours, spots, onChange }: SilenceProps) {
  const t = useLanguage().brief
  const best = stageOf(brief)
  const more = numbered(best.map, best.side)
  return (
    <>
      <p className="mt-3 max-w-prose">
        {map.played ? t.silence(map.played, team, map.map, ours) : t.unseen(team, map.map)} {!map.played && spots > 0 && t.otherTeams}
      </p>
      {more > 0 && (
        <button type="button" onClick={() => onChange({ map: best.map.map, side: best.side })} className="mt-2 font-semibold underline print:hidden">
          {t.most(best.map.map, best.side, more)}
        </button>
      )}
    </>
  )
}

/** The film loads after the brief, because the brief is what you came for. Null means that it did not arrive. */
function useReel(team: string, map: string): Reel | null | undefined {
  const [answer, setAnswer] = useState<{ team: string; map: string; reel: Reel | null }>()
  useEffect(() => {
    let current = true
    const put = (reel: Reel | null) => current && setAnswer({ team, map, reel })
    load<Reel>(`reel/${team}/${map}.json`).then(put, () => put(null))
    return () => {
      current = false
    }
  }, [team, map])
  return answer?.team === team && answer.map === map ? answer.reel : undefined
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
    const end = () => {
      introduced = true
      setOn(false)
    }
    // Somebody who prints right away wants the forecast on paper. The browser takes its picture as soon as this returns.
    const endNow = () => flushSync(end)
    window.addEventListener('beforeprint', endNow)
    const timer = setTimeout(end, 1400)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('beforeprint', endNow)
    }
  }, [on, wanted, ready])
  return on
}
