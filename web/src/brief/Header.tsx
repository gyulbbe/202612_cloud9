import type { Brief, Fixture, Index, Team } from '../data/types'
import type { View } from '../data/view'
import { capital, longDate } from '../data/words'
import { Segmented } from '../ui/Segmented'
import { Wordmark } from '../ui/Wordmark'

interface Props {
  index: Index
  teams: Map<string, Team>
  view: View
  fixture?: Fixture
  brief: Brief
  onChange: (part: Partial<View>) => void
}

export function Header({ index, teams, view, fixture, brief, onChange }: Props) {
  const name = (id: string) => teams.get(id)?.name ?? 'Unknown'
  const opponentOf = (ids: string[]) => ids.find((t) => !index.home.includes(t)) ?? ids[1]!
  const homeOf = (ids: string[]) => ids.find((t) => index.home.includes(t)) ?? ids[0]!
  const opponents = index.teams.filter((t) => !index.home.includes(t.id))

  return (
    <header className="relative z-10 flex flex-col gap-3 px-3 pt-3 lg:px-6 lg:pt-5 print:px-0 print:pt-0">
      <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
        <Wordmark />
        <label className="order-3 w-full min-w-0 sm:order-none sm:w-auto print:hidden">
          <span className="sr-only">Match</span>
          <select
            value={view.match === 'next' ? `next/${view.team}` : view.match}
            onChange={(e) => {
              const v = e.target.value
              if (v.startsWith('next/')) onChange({ match: 'next', team: v.slice(5), map: '' })
              else onChange({ match: v, team: opponentOf(index.fixtures.find((f) => f.id === v)!.teams), map: '' })
            }}
            className="bg-sky-pale h-10 w-full rounded-full sm:w-auto border-r-[12px] border-transparent pl-4 text-[15px] font-semibold"
          >
            <optgroup label="Replay a match">
              {index.fixtures.toReversed().map((f) => (
                <option key={f.id} value={f.id}>
                  {name(homeOf(f.teams))} v {name(opponentOf(f.teams))}, {longDate(f.date)}
                </option>
              ))}
            </optgroup>
            <optgroup label="Prepare for the next one">
              {opponents.map((t) => (
                <option key={t.id} value={`next/${t.id}`}>
                  Next match v {t.name}
                </option>
              ))}
            </optgroup>
          </select>
        </label>
        <nav className="flex items-center gap-4 text-[15px] font-semibold print:hidden">
          <button type="button" onClick={() => window.print()} className="hover:underline">
            Print
          </button>
          <a href="#/proof" className="hover:underline">
            Does it work?
          </a>
        </nav>
      </div>
      <p className="hidden text-lg font-bold print:block">
        {name(brief.team)} · {capital(view.map || brief.maps[0]!.map)} · {view.side}
        {fixture ? ` · ${longDate(fixture.match.date)}` : ' · next match'}
      </p>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 print:hidden">
        <Segmented
          label="Map"
          onSky
          value={view.map || brief.maps[0]!.map}
          onChange={(map) => onChange({ map })}
          options={brief.maps.map((m) => ({ value: m.map, label: capital(m.map) }))}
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
            options={[
              { value: 'defense', label: 'Defending' },
              { value: 'attack', label: 'Attacking' },
            ]}
          />
        </div>
      </div>
    </header>
  )
}
