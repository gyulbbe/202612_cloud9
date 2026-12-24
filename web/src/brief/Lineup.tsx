import type { Choice, MapSheet } from '../data/types'
import { agentName, capital, percent } from '../data/words'
import type { LineupRow } from './model'

/** Five players, one line each: who they play, where they stand, what they buy. A narrow panel has no room for a column each. */
export function Lineup({ rows, sheet, defending }: { rows: LineupRow[]; sheet: MapSheet; defending: boolean }) {
  return (
    <section className="@container mt-7 break-inside-avoid">
      <h2 className="text-xl font-extrabold">Who plays what</h2>
      <table className="mt-2 w-full text-sm">
        <thead>
          <tr className="text-ink-2 text-left text-[13px]">
            <th className="py-1.5 pr-2 font-medium">Player</th>
            <th className="hidden py-1.5 pr-2 font-medium @min-[440px]:table-cell">Agent</th>
            {defending && (
              <th className="py-1.5 pr-3 font-medium" colSpan={sheet.sites.length}>
                Guards after 5 s
              </th>
            )}
            <th className="hidden px-2 py-1.5 font-medium @min-[440px]:table-cell">Op</th>
            <th className="hidden py-1.5 font-medium @min-[440px]:table-cell">Pistol round</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className="border-line border-t">
              <th scope="row" className="py-2 pr-2 text-left font-normal @min-[440px]:whitespace-nowrap">
                <b className="font-bold">{r.name}</b>
                <span className="@min-[440px]:hidden">
                  {' '}
                  <Agent row={r} />
                  <span className="text-ink-2 block text-[13px]">{[operatorOf(r, 0.05) && `Op ${operatorOf(r)}`, pistolOf(r)].filter(Boolean).join(', ')}</span>
                </span>
              </th>
              <td className="hidden py-2 pr-2 whitespace-nowrap @min-[440px]:table-cell">
                <Agent row={r} />
              </td>
              {defending && sheet.sites.map((s, i) => <Guard key={s.label} site={s.label} choice={r.known ? r.guards : undefined} index={i} />)}
              <td className="hidden px-2 py-2 tabular-nums @min-[440px]:table-cell">{operatorOf(r) ?? '–'}</td>
              <td className="hidden py-2 whitespace-nowrap @min-[440px]:table-cell">{pistolOf(r) ?? '–'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-ink-2 mt-2 text-[13px]">
        “Hard to say” means no agent reaches 33%. Op: chance of holding the Operator when the team has full buys. Where it is held from does not repeat, so we do not guess.
      </p>
    </section>
  )
}

function Agent({ row: { agent, known, agentChance } }: { row: LineupRow }) {
  if (!agent) return <span className="text-ink-2">no film</span>
  if (!known) {
    return (
      <span className="text-ink-2" title={`Most likely ${agentName(agent)}, ${percent(agentChance)}`}>
        hard to say
      </span>
    )
  }
  return (
    <>
      {agentName(agent)} <span className="text-ink-2">{percent(agentChance)}</span>
    </>
  )
}

const operatorOf = (r: LineupRow, least = 0) => (r.known && r.operator && r.operator.options[0]!.p >= least ? percent(r.operator.options[0]!.p) : undefined)
const pistolOf = (r: LineupRow) => (r.known && r.pistol ? `${capital(r.pistol.options[0]!.label)} ${percent(r.pistol.options[0]!.p)}` : undefined)

function Guard({ choice, index, site }: { choice?: Choice; index: number; site: string }) {
  const o = choice?.options[index]
  if (!o) return <td className="text-ink-3 py-2 pr-1">–</td>
  return (
    <td className="py-1 pr-1">
      <span className="bg-sky-soft relative block min-w-12 overflow-hidden rounded-md px-1.5 py-1 text-[13px] tabular-nums @min-[440px]:min-w-13">
        <span className="bg-sky/55 absolute inset-y-0 left-0" style={{ width: percent(o.p) }} />
        <span className="relative flex justify-between gap-1">
          <b className="font-bold">{site}</b>
          {percent(o.p)}
        </span>
      </span>
    </td>
  )
}
