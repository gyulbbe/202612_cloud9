import { useMemo, type ReactNode } from 'react'
import type { Bin, Reel, Side } from '../data/types'
import { abilityName, agentName, capital, count, percent } from '../data/words'
import { Segmented } from '../ui/Segmented'
import { choicesOf, sampleOf, tallies, type Dot, type FilmFilter, type Layer } from './film'
import type { LineupRow } from './model'

interface Props {
  reel: Reel
  side: Side
  before?: string
  filmSays: Bin
  lineup: LineupRow[]
  filter: FilmFilter
  onFilter: (f: FilmFilter) => void
  dots: Dot[]
  spotlight?: { player: string; what: string }
  onSpotlight: (s?: { player: string; what: string }) => void
}

/** The picture every other tool stops at, with the filters a coach expects. */
export function FilmPanel({ reel, side, before, filmSays, lineup, filter, onFilter, dots, spotlight, onSpotlight }: Props) {
  const names = useMemo(() => new Map(reel.players.map((p) => [p.id, p.name])), [reel])
  const rows = useMemo(() => tallies(dots), [dots])
  const choices = useMemo(() => choicesOf(reel, side, filter, before), [reel, side, filter, before])
  const sample = sampleOf(reel, side, filter, before)
  const known = reel.matches.map((m) => !before || m.date < before)
  const patches = [...new Set(reel.patches.filter((_, i) => known[i]))].toSorted().toReversed()
  const agents = [...new Set(reel.agents.filter((_, i) => known[i]).flat())].filter(Boolean).toSorted()
  const set = (part: Partial<FilmFilter>) => onFilter({ ...filter, ...part })
  const most = rows[0]?.n ?? 1
  const total = rows.reduce((n, r) => n + r.n, 0)
  // Nobody thinks in seconds with an Operator in hand, so that layer counts shares.
  const amount = (n: number) => (filter.layer === 'operator' ? percent(n / total) : n.toLocaleString('en'))
  const unit = { operator: 'of the time', kills: 'kills', utility: 'uses' }[filter.layer]
  const label = (what: string) => (filter.layer === 'utility' ? abilityName(what) : capital(what))
  const bands = filter.layer === 'operator' ? ['first 20 s', '20–40 s', 'later'] : ['up to 15 s', '15–40 s', 'later']

  return (
    <>
      <p className="text-ink-2 mt-3">
        {{ utility: 'Utility used', kills: 'Kills', operator: 'Operators held' }[filter.layer]} in {count(sample.matches, 'match', 'matches')},{' '}
        {count(sample.rounds, 'round')}.{' '}
        {filter.layer === 'utility' && (
          <>
            Counting film like this oversells: league-wide, what looks like a {percent(filmSays.said)} habit comes back {percent(filmSays.was)} of the time. A dot is where the
            player stood, not where it landed.
          </>
        )}
        {filter.layer === 'operator' && (
          <>
            <Holders lineup={lineup} /> Who holds it carries over to the next match. Where they hold it does{' '}
            <a href="#/proof" className="text-ink font-semibold underline">
              not
            </a>
            , so read the map as history.
          </>
        )}
      </p>
      <div className="mt-4">
        <Segmented<Layer>
          label="Film layer"
          value={filter.layer}
          onChange={(layer) => set({ layer, what: '' })}
          options={[
            { value: 'utility', label: 'Utility' },
            { value: 'operator', label: 'Operator' },
            { value: 'kills', label: 'Kills' },
          ]}
        />
      </div>
      <div className="@container mt-4">
        <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 @min-[440px]:auto-cols-fr @min-[440px]:grid-flow-col @min-[440px]:grid-cols-none">
          <Pick label="Player" value={filter.player} onChange={(player) => set({ player })} all="All players">
            {reel.players
              .filter((p) => choices.players.has(p.id) || p.id === filter.player)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {!lineup.some((r) => r.id === p.id) && ' (not in this line-up)'}
                </option>
              ))}
          </Pick>
          {filter.layer !== 'operator' && (
            <Pick label={filter.layer === 'utility' ? 'Ability' : 'Weapon'} value={filter.what} onChange={(what) => set({ what })} all="Everything">
              {[...choices.whats].map((w) => (
                <option key={w} value={w}>
                  {label(w)}
                </option>
              ))}
            </Pick>
          )}
          <Pick label="Line-up with" value={filter.comp} onChange={(comp) => set({ comp })} all="Any agent">
            {agents.map((a) => (
              <option key={a} value={a}>
                {agentName(a)}
              </option>
            ))}
          </Pick>
          <Pick label="Patch" value={filter.patch} onChange={(patch) => set({ patch })} all="All patches">
            {patches.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Pick>
        </div>
      </div>
      <fieldset className="mt-3 flex flex-wrap gap-2">
        <legend className="text-ink-2 mb-1.5 text-[13px]">Time into the round</legend>
        {bands.map((b, i) => (
          <button
            key={b}
            type="button"
            aria-pressed={filter.bands[i]}
            onClick={() => set({ bands: filter.bands.map((on, j) => (i === j ? !on : on)) as FilmFilter['bands'] })}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${filter.bands[i] ? 'bg-ink text-cloud' : 'bg-sky-soft'}`}
          >
            {b}
          </button>
        ))}
      </fieldset>
      <ol className="mt-5">
        {rows.slice(0, 16).map((r) => {
          const on = spotlight?.player === r.player && spotlight.what === r.what
          return (
            <li key={r.player + r.what}>
              <button
                type="button"
                onPointerEnter={() => onSpotlight(r)}
                onPointerLeave={() => onSpotlight()}
                onFocus={() => onSpotlight(r)}
                onBlur={() => onSpotlight()}
                onClick={() => set(filter.what === r.what && filter.player === r.player ? { what: '', player: '' } : { what: r.what, player: r.player })}
                className={`grid w-full grid-cols-[minmax(0,11rem)_1fr_7rem] items-center gap-3 rounded-lg px-2 py-1.5 text-left text-sm ${on ? 'bg-sky-soft' : ''}`}
              >
                <span className="truncate">
                  <b className="font-bold">{names.get(r.player)}</b> {filter.layer !== 'operator' && label(r.what)}
                </span>
                <span className="h-2">
                  <span className={`block h-full rounded-r-[4px] ${on ? 'bg-echo' : 'bg-ink/70'}`} style={{ width: `${(r.n / most) * 100}%` }} />
                </span>
                <span className="text-right tabular-nums">
                  {amount(r.n)}
                  {r === rows[0] && <span className="text-ink-2"> {unit}</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      {!rows.length && <p className="mt-4">Nothing on film with these filters. Choose all players, all patches or more of the round.</p>}
    </>
  )
}

/** Who is likely to hold the Operator in the next match, when the team has the money. */
function Holders({ lineup }: { lineup: LineupRow[] }) {
  const likely = lineup
    .map((r) => ({ name: r.name, p: (r.known && r.operator?.options[0]?.p) || 0 }))
    .filter((r) => r.p >= 0.1)
    .toSorted((a, b) => b.p - a.p)
  if (!likely.length) return <>Next match nobody in the likely line-up holds it in more than one full buy out of ten.</>
  return (
    <>
      On full buys of the next match, expect it with{' '}
      {likely.map((r, i) => (
        <span key={r.name} className="text-ink">
          {i > 0 && ', '}
          <b className="font-bold">{r.name}</b> {percent(r.p)}
        </span>
      ))}
      .
    </>
  )
}

function Pick({ label, value, onChange, all, children }: { label: string; value: string; onChange: (v: string) => void; all: string; children: ReactNode }) {
  return (
    <label className="text-ink-2 block text-[13px]">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="border-line text-ink bg-cloud mt-1 block h-9 w-full rounded-lg border px-2 text-sm font-medium"
      >
        <option value="">{all}</option>
        {children}
      </select>
    </label>
  )
}
