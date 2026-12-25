import type { Brief, Fixture, Index, Side, Team } from '../data/types'
import type { View } from '../data/view'
import { capital } from '../data/words'
import { LanguageSwitch, useLanguage } from '../language/Languages'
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
  onPrintAll: () => void
}

export function Header({ index, teams, view, fixture, brief, onChange, onPrintAll }: Props) {
  const t = useLanguage()
  const name = (id: string) => teams.get(id)?.name ?? '?'
  const opponentOf = (ids: string[]) => ids.find((id) => !index.home.includes(id)) ?? ids[1]!
  const homeOf = (ids: string[]) => ids.find((id) => index.home.includes(id)) ?? ids[0]!
  const sheets = sheetsOf(brief).length
  const scores = new Map(index.scores.map((s) => [`${s.match}/${s.team}`, s]))
  const said = (habits = 0, film = 0) => (habits ? t.header.habits(habits) : film ? t.header.nothing : t.header.noFilm)
  /** Another match starts with the forecast, on the map with most to say. */
  const afresh = { map: undefined, side: undefined, mode: 'again' } as const

  return (
    <header className="relative z-10 flex flex-col gap-3 px-3 pt-3 lg:px-6 lg:pt-5 print:px-0 print:pt-0">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
        <Wordmark />
        <label className="order-3 w-full min-w-0 sm:order-none sm:w-auto sm:max-w-[30rem] sm:flex-1 sm:basis-60 print:hidden">
          <span className="sr-only">{t.header.match}</span>
          <select
            value={view.match === 'next' ? `next/${view.team}` : view.match}
            onChange={(e) => {
              const v = e.target.value
              if (v.startsWith('next/')) onChange({ match: 'next', team: v.slice(5), ...afresh })
              else onChange({ match: v, team: opponentOf(index.fixtures.find((f) => f.id === v)!.teams), ...afresh })
            }}
            className="bg-sky-pale h-10 w-full rounded-full border-r-[12px] border-transparent pl-4 text-[15px] font-semibold text-ellipsis"
          >
            <optgroup label={t.header.prepare}>
              {index.next.map((n) => (
                <option key={n.team} value={`next/${n.team}`}>
                  {(index.home.includes(n.team) ? t.header.ourNext : t.header.next)(name(n.team))}: {said(n.habits, teams.get(n.team)?.matches)}
                </option>
              ))}
            </optgroup>
            <optgroup label={t.header.replay}>
              {index.fixtures.toReversed().map((f) => {
                const score = scores.get(`${f.id}/${opponentOf(f.teams)}`)
                return (
                  <option key={f.id} value={f.id}>
                    {t.game(name(homeOf(f.teams)), name(opponentOf(f.teams)))}, {t.date(f.date)}: {said(score?.habits, score?.film)}
                  </option>
                )
              })}
            </optgroup>
          </select>
        </label>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px] font-semibold whitespace-nowrap print:hidden">
          <button type="button" onClick={() => window.print()} className="hover:underline">
            {t.header.print}
          </button>
          {sheets > 1 && (
            <button type="button" onClick={onPrintAll} className="hover:underline">
              {t.header.printAll(sheets)}
            </button>
          )}
          <a href="#/proof" className="hover:underline">
            {t.header.proof}
          </a>
          <LanguageSwitch />
        </nav>
      </div>
      <p className="hidden text-lg font-bold print:block">
        {name(brief.team)} · {t.map(view.map)} · {t.side[view.side]} · {fixture ? t.date(fixture.match.date) : t.header.nextMatch}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 print:hidden">
        <Segmented
          label={t.header.map}
          onSky
          value={view.map}
          onChange={(map) => onChange({ map })}
          options={brief.maps.map((m) => ({ value: m.map, label: t.map(m.map), count: SIDES.reduce((n, s) => n + numbered(m, s), 0) }))}
        />
        <div className="flex flex-wrap gap-2">
          {fixture && (
            <Segmented
              label={t.header.team}
              onSky
              value={view.team}
              onChange={(team) => onChange({ team })}
              options={fixture.briefs
                .map((b) => b.team)
                .toSorted((a, b) => Number(index.home.includes(a)) - Number(index.home.includes(b)))
                .map((id) => ({ value: id, label: index.home.includes(id) ? t.header.us : name(id) }))}
            />
          )}
          <Segmented
            label={t.header.side}
            onSky
            value={view.side}
            onChange={(side) => onChange({ side })}
            options={SIDES.map((s) => ({ value: s, label: capital(t.doing[s]), count: numbered(brief.maps.find((m) => m.map === view.map)!, s) }))}
          />
        </div>
      </div>
    </header>
  )
}
