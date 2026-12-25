import type { Brief, Fixture, Index, Side, Team } from '../data/types'
import type { View } from '../data/view'
import { capital, count, longDate } from '../data/words'
import { Segmented } from '../ui/Segmented'
import { Wordmark } from '../ui/Wordmark'
import { numbered, sheetsOf, SIDES } from './model'

interface Props {
  index: Index
  teams: Map<string, Team>
  /** With the map and the side that are on screen. */
  view: View & { map: string; side: Side }
  fixture?: Fixture
  brief: Brief
  onChange: (part: Partial<View>) => void
  onPrintAll?: () => void
}

export function Header({ index, teams, view, fixture, brief, onChange, onPrintAll }: Props) {
  const name = (id: string) => teams.get(id)?.name ?? 'Unknown'
  const opponentOf = (ids: string[]) => ids.find((t) => !index.home.includes(t)) ?? ids[1]!
  const homeOf = (ids: string[]) => ids.find((t) => index.home.includes(t)) ?? ids[0]!
  const scores = new Map(index.scores.map((s) => [`${s.match}/${s.team}`, s]))
  const sheets = sheetsOf(brief)
  const said = (habits = 0, film = 0) => (habits ? count(habits, 'habit') : film ? 'nothing that repeats' : 'no film on these maps')
  /** Another match starts with the forecast, on the map with most to say. */
  const afresh = { map: undefined, side: undefined, mode: 'again' } as const

  return (
    <header className="relative z-10 flex flex-col gap-3 px-3 pt-3 lg:px-6 lg:pt-5 print:px-0 print:pt-0">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
        <Wordmark />
        <label className="order-3 w-full min-w-0 sm:order-none sm:w-auto sm:max-w-[30rem] sm:flex-1 sm:basis-60 print:hidden">
          <span className="sr-only">Match</span>
          <select
            value={view.match === 'next' ? `next/${view.team}` : view.match}
            onChange={(e) => {
              const v = e.target.value
              if (v.startsWith('next/')) onChange({ match: 'next', team: v.slice(5), ...afresh })
              else onChange({ match: v, team: opponentOf(index.fixtures.find((f) => f.id === v)!.teams), ...afresh })
            }}
            className="bg-sky-pale h-10 w-full rounded-full border-r-[12px] border-transparent pl-4 text-[15px] font-semibold text-ellipsis"
          >
            <optgroup label="Prepare for the next match">
              {index.next.map((n) => (
                <option key={n.team} value={`next/${n.team}`}>
                  {index.home.includes(n.team) ? `Us, ${name(n.team)}` : `Next match v ${name(n.team)}`}: {said(n.habits, teams.get(n.team)?.matches)}
                </option>
              ))}
            </optgroup>
            <optgroup label="Replay a match">
              {index.fixtures.toReversed().map((f) => {
                const score = scores.get(`${f.id}/${opponentOf(f.teams)}`)
                return (
                  <option key={f.id} value={f.id}>
                    {name(homeOf(f.teams))} v {name(opponentOf(f.teams))}, {longDate(f.date)}: {said(score?.habits, score?.film)}
                  </option>
                )
              })}
            </optgroup>
          </select>
        </label>
        <nav className="flex items-center gap-4 text-[15px] font-semibold whitespace-nowrap print:hidden">
          <button type="button" onClick={() => window.print()} className="hover:underline">
            Print
          </button>
          {onPrintAll && sheets.length > 1 && (
            <button type="button" onClick={onPrintAll} className="hover:underline">
              Print all {sheets.length}
            </button>
          )}
          <a href="#/proof" className="hover:underline">
            Does it work?
          </a>
        </nav>
      </div>
      <p className="hidden text-lg font-bold print:block">
        {name(brief.team)} · {capital(view.map)} · {view.side}
        {fixture ? ` · ${longDate(fixture.match.date)}` : ' · next match'}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 print:hidden">
        <Segmented
          label="Map"
          onSky
          value={view.map}
          onChange={(map) => onChange({ map })}
          options={brief.maps.map((m) => ({ value: m.map, label: capital(m.map), count: SIDES.reduce((n, s) => n + numbered(m, s), 0) }))}
        />
        <div className="flex flex-wrap gap-2">
          {fixture && (
            <Segmented
              label="Team to scout"
              onSky
              value={view.team}
              onChange={(team) => onChange({ team })}
              options={fixture.briefs
                .map((b) => b.team)
                .toSorted((a, b) => Number(index.home.includes(a)) - Number(index.home.includes(b)))
                .map((id) => ({ value: id, label: index.home.includes(id) ? 'Us' : name(id) }))}
            />
          )}
          <Segmented
            label="Side"
            onSky
            value={view.side}
            onChange={(side) => onChange({ side })}
            options={SIDES.map((s) => ({ value: s, label: s === 'defense' ? 'Defending' : 'Attacking', count: numbered(brief.maps.find((m) => m.map === view.map)!, s) }))}
          />
        </div>
      </div>
    </header>
  )
}
