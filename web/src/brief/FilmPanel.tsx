import { useMemo, type ReactNode } from 'react'
import type { Bin, Reel, Side } from '../data/types'
import { percent } from '../data/words'
import { useLanguage } from '../language/Languages'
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
  const t = useLanguage()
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
  const amount = (n: number) => (filter.layer === 'operator' ? percent(n / total) : t.number(n))
  const label = (what: string) => (filter.layer === 'utility' ? t.fullAbility(what) : t.weapon(what))

  return (
    <>
      <p className="text-ink-2 mt-3">
        {t.film.sample(filter.layer, sample.matches, sample.rounds)} {filter.layer === 'utility' && t.film.oversells(filmSays.said, filmSays.was)}
        {filter.layer === 'operator' && (
          <>
            <Holders lineup={lineup} />{' '}
            {t.film.history((text) => (
              <a href="#/proof" className="text-ink font-semibold underline">
                {text}
              </a>
            ))}
          </>
        )}
      </p>
      <div className="mt-4">
        <Segmented<Layer>
          label={t.film.layer}
          value={filter.layer}
          onChange={(layer) => set({ layer, what: '' })}
          options={(['utility', 'operator', 'kills'] as const).map((layer) => ({ value: layer, label: t.film.layers[layer] }))}
        />
      </div>
      <div className="@container mt-4">
        <div className="grid grid-cols-2 gap-x-3 gap-y-2.5 @min-[440px]:auto-cols-fr @min-[440px]:grid-flow-col @min-[440px]:grid-cols-none">
          <Pick label={t.film.player} value={filter.player} onChange={(player) => set({ player })} all={t.film.allPlayers}>
            {reel.players
              .filter((p) => choices.players.has(p.id) || p.id === filter.player)
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {lineup.some((r) => r.id === p.id) ? p.name : `${p.name} ${t.film.notInLineup}`}
                </option>
              ))}
          </Pick>
          {filter.layer !== 'operator' && (
            <Pick label={filter.layer === 'utility' ? t.film.ability : t.film.weapon} value={filter.what} onChange={(what) => set({ what })} all={t.film.everything}>
              {[...choices.whats].map((w) => (
                <option key={w} value={w}>
                  {label(w)}
                </option>
              ))}
            </Pick>
          )}
          <Pick label={t.film.comp} value={filter.comp} onChange={(comp) => set({ comp })} all={t.film.anyAgent}>
            {agents.map((a) => (
              <option key={a} value={a}>
                {t.agent(a)}
              </option>
            ))}
          </Pick>
          <Pick label={t.film.patch} value={filter.patch} onChange={(patch) => set({ patch })} all={t.film.allPatches}>
            {patches.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Pick>
        </div>
      </div>
      <fieldset className="mt-3 flex flex-wrap gap-2">
        <legend className="text-ink-2 mb-1.5 text-[13px]">{t.film.time}</legend>
        {(filter.layer === 'operator' ? t.film.operatorBands : t.film.bands).map((b, i) => (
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
                  {r === rows[0] && <span className="text-ink-2">{t.film.unit[filter.layer]}</span>}
                </span>
              </button>
            </li>
          )
        })}
      </ol>
      {!rows.length && <p className="mt-4">{t.film.empty}</p>}
    </>
  )
}

/** Who is likely to hold the Operator in the next match, when the team has the money. */
function Holders({ lineup }: { lineup: LineupRow[] }) {
  const t = useLanguage().film
  const likely = lineup
    .map((r) => ({ name: r.name, p: (r.known && r.operator?.options[0]?.p) || 0 }))
    .filter((r) => r.p >= 0.1)
    .toSorted((a, b) => b.p - a.p)
  if (!likely.length) return t.noHolder
  return t.holders(likely, (text) => <b className="text-ink font-bold">{text}</b>)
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
