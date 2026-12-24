import { use, useEffect, useMemo, useState } from 'react'
import { load } from '../data/load'
import type { Brief, Fixture, Index, MapSheet, Reel, Side, Team } from '../data/types'
import type { View } from '../data/view'
import { capital, longDate, percent } from '../data/words'
import { after } from '../engine'
import { Segmented } from '../ui/Segmented'
import { dotsOf, EVERYTHING, type FilmFilter, type Layer } from './film'
import { FilmPanel } from './FilmPanel'
import { HabitList } from './HabitList'
import { Key } from './Key'
import { Header } from './Header'
import { Lineup } from './Lineup'
import { useMarks } from './live'
import { MapStage } from './MapStage'
import { habitsOf, lineupOf, mapOf, roundsOf } from './model'
import { MinorHabits } from './MinorHabits'
import { SetupCard } from './SetupCard'
import { costsOf, setupsOf } from './setups'
import { Standard } from './Standard'
import { Timeline } from './Timeline'

interface Props {
  index: Index
  maps: MapSheet[]
  view: View
  go: (v: View, replace?: boolean) => void
}

const HALF_A_YEAR = 182 * 86_400_000

/** Whether the opening move, film turning into forecast, has been shown in this tab. */
let introduced = false

export function BriefPage({ index, maps, view, go }: Props) {
  const teams = useMemo(() => new Map(index.teams.map((t) => [t.id, t])), [index])
  const fixture = view.match === 'next' ? undefined : use(load<Fixture>(`fixture/${view.match}.json`))
  const brief = fixture ? fixture.briefs.find((b) => b.team === view.team)! : use(load<Brief>(`upcoming/${view.team}.json`))
  const map = useMemo(() => mapOf(brief, view.map, view.side), [brief, view.map, view.side])
  const sheet = maps.find((m) => m.id === map.map)!
  const team = teams.get(brief.team)!
  const before = fixture?.match.date

  const habits = useMemo(() => habitsOf(brief, map, view.side), [brief, map, view.side])
  const rounds = useMemo(() => roundsOf(fixture, brief, map.map, view.side), [fixture, brief, map, view.side])
  const played = Math.min(view.round, rounds.length)
  const marks = useMarks(`${view.match}/${brief.team}/${map.map}/${view.side}`)
  const forecasts = useMemo(
    () => new Map(habits.map((h) => [h.key, after(h.spot, fixture ? (h.spot.actual?.slice(0, played) ?? '') : marks.known(h.key))])),
    [habits, played, fixture, marks],
  )

  const reel = useReel(brief.team, map.map)
  const [filter, setFilter] = useState<FilmFilter>(EVERYTHING)
  const [spotlight, setSpotlight] = useState<{ player: string; what: string }>()
  const [active, setActive] = useState<string | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const intro = useIntro(view.mode === 'again' && view.round === 0, reel !== undefined)
  const gathered = view.mode === 'again' && !intro
  const dots = useMemo(() => (reel ? dotsOf(reel, view.side, view.mode === 'did' ? filter : EVERYTHING, habits, before) : []), [reel, view.side, view.mode, filter, habits, before])

  const setups = useMemo(() => (view.side === 'defense' ? setupsOf(brief, map, played) : []), [brief, map, view.side, played])
  const costs = useMemo(() => costsOf(setups), [setups])
  const happened = useMemo(() => new Set(played ? habits.filter((h) => h.spot.actual?.[played - 1] === '1').map((h) => h.key) : []), [habits, played])

  const theirs = habits.filter((h) => h.kind === 'theirs')
  const defaults = theirs.length || !map[view.side].defaults?.length ? undefined : map[view.side].defaults
  const whole = index.scores.find((s) => s.match === view.match && s.team === brief.team)
  const ours = index.home.includes(brief.team)
  const faded = !fixture && Date.parse(index.teams[0]!.last) - Date.parse(team.last) > HALF_A_YEAR
  const to = (part: Partial<View>) => {
    setOpen(null)
    setSpotlight(undefined)
    setFilter(EVERYTHING)
    go({ ...view, map: map.map, round: 0, ...part })
  }

  return (
    <div className="flex min-h-full flex-col lg:h-full lg:flex-row print:h-auto print:flex-row">
      <main className="bg-sky relative flex flex-col lg:min-w-0 lg:flex-1 print:w-[52%] print:bg-transparent">
        <Header index={index} teams={teams} view={{ ...view, map: map.map }} fixture={fixture} brief={brief} onChange={to} />
        {/* A few map tabs leave the middle of the header free for the top of the map. A full row of them does not. */}
        <div
          className={`relative min-h-[78vw] flex-1 sm:min-h-[560px] lg:min-h-0 print:mt-0 print:h-[158mm] print:min-h-0 print:flex-none ${brief.maps.length <= 4 ? 'lg:-mt-12' : ''}`}
        >
          <div className="absolute inset-x-3 inset-y-2 lg:inset-x-6 print:scale-130">
            <MapStage
              sheet={sheet}
              habits={habits}
              forecasts={forecasts}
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
          {view.mode === 'again' && theirs.length > 0 && <Key plants={habits.some((h) => h.kind === 'plant')} aims={theirs.some((h) => h.spot.aim !== undefined)} />}
        </div>
        <div className="flex flex-col gap-3 p-3 lg:px-6 lg:pb-5 print:hidden">
          <div className="flex justify-center">
            <Segmented<View['mode']>
              label="What to show"
              onSky
              size="big"
              value={view.mode}
              onChange={(mode) => {
                setSpotlight(undefined)
                go({ ...view, mode })
              }}
              options={[
                { value: 'did', label: 'What they did' },
                { value: 'again', label: 'What they’ll do again' },
              ]}
            />
          </div>
          {fixture && view.mode === 'again' && (
            <Timeline
              rounds={rounds}
              round={played}
              onRound={(round) => go({ ...view, round }, true)}
              habits={habits}
              sheet={sheet}
              team={team.name}
              attacking={view.side === 'attack'}
              whole={whole}
            />
          )}
        </div>
      </main>

      <aside className="bg-cloud w-full px-5 py-5 lg:w-[clamp(430px,37vw,620px)] lg:overflow-y-auto lg:px-7 lg:py-6 print:w-[48%] print:overflow-visible print:py-0 print:pr-0 print:[zoom:0.66]">
        {view.mode === 'did' ? (
          <>
            <Title count={dots.reduce((n, d) => n + d.n, 0)} team={team} map={sheet.name} side={view.side} layer={filter.layer} />
            {reel && (
              <FilmPanel
                reel={reel}
                side={view.side}
                before={before}
                filmSays={index.filmSays}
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
            <Title count={theirs.length} team={team} map={sheet.name} side={view.side} ours={ours} />
            {theirs.length ? (
              <>
                {!fixture && (
                  <p className="text-ink-2 mt-2 text-sm print:hidden">
                    Match on? Tap a square per round and the forecast follows.{' '}
                    {marks.any && (
                      <button type="button" onClick={marks.clear} className="text-ink font-semibold underline">
                        Clear all squares
                      </button>
                    )}
                  </p>
                )}
                <div className="mt-3">
                  <HabitList
                    habits={theirs}
                    brief={brief}
                    names={index.names}
                    forecasts={forecasts}
                    active={active}
                    onActive={setActive}
                    open={open}
                    onOpen={setOpen}
                    played={played}
                    total={rounds.length}
                    marks={fixture ? undefined : marks}
                  />
                </div>
              </>
            ) : (
              <p className="mt-3 max-w-prose">
                {!map.played
                  ? `We have never seen ${team.name} on ${sheet.name}. Anything we said about them now would be a guess.`
                  : faded
                    ? `The last film of ${team.name} is from ${longDate(team.last)}. Habits that old have faded, so prepare for the average team.`
                    : `${map.played} earlier ${map.played === 1 ? 'match' : 'matches'} on ${sheet.name} and nothing that sets ${team.name} apart. Prepare for the average team and spend the hour elsewhere.`}
              </p>
            )}
            {defaults && <Standard rows={defaults} map={sheet.name} />}
            <MinorHabits habits={habits} forecasts={forecasts} onActive={setActive} />
            <SetupCard setups={setups} sheet={sheet} />
            <Lineup rows={lineupOf(brief, map, view.side)} sheet={sheet} defending={view.side === 'defense'} />
            <p className="text-ink-2 border-line mt-7 border-t pt-4 text-[13px]">
              {index.words.map((w) => `${capital(w.verdict.toLowerCase())}: said ${percent(w.said)}, came true ${percent(w.was)}`).join('. ')}. Graded on{' '}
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

/** Says how much there is on film ([layer] set) or how much of it will come back. */
function Title({ count, team, map, side, layer, ours = false }: { count: number; team: Team; map: string; side: Side; layer?: Layer; ours?: boolean }) {
  const n = `${count.toLocaleString('en')} ${count === 1 ? 'thing' : 'things'}`
  const film = { utility: `${n} ${team.name} did`, operator: `Where ${team.name} held the Operator`, kills: `Where ${team.name} got ${count.toLocaleString('en')} kills` }
  const things = layer
    ? film[layer]
    : ours
      ? `${count ? n : 'Nothing'} ${team.name} gives away`
      : count
        ? `${n} ${team.name} will do again`
        : `Nothing certain about ${team.name}`
  return (
    <h1 className="text-[clamp(26px,2.3vw,38px)] leading-[1.05] font-extrabold text-balance font-stretch-[110%]">
      {things} {side === 'defense' ? 'defending' : 'attacking'} on {map}
    </h1>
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
