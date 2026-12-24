import type { Choice, MapSheet } from '../data/types'
import { agentName, capital, percent } from '../data/words'
import type { LineupRow } from './model'

/** Five players, one line each: who they play, where they stand, what they buy. */
export function Lineup({ rows, sheet, defending }: { rows: LineupRow[]; sheet: MapSheet; defending: boolean }) {
  return (
    <section className="mt-7">
      <h2 className="text-xl font-extrabold">Who plays what</h2>
      <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-label="Who plays what">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-ink-2 text-left text-[13px]">
              <th className="py-1.5 pr-3 font-medium">Player</th>
              <th className="py-1.5 pr-3 font-medium">Agent</th>
              {defending && (
                <th className="py-1.5 pr-3 font-medium" colSpan={sheet.sites.length}>
                  Guards at 0:05
                </th>
              )}
              <th className="py-1.5 pr-3 font-medium">Operator</th>
              <th className="py-1.5 font-medium">Pistol round</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-line border-t">
                <th scope="row" className="py-2 pr-3 text-left font-bold whitespace-nowrap">
                  {r.name}
                </th>
                <td className="py-2 pr-3 whitespace-nowrap">
                  {r.agent ? (
                    <>
                      {agentName(r.agent)} <span className="text-ink-2">{percent(r.agentChance)}</span>
                    </>
                  ) : (
                    <span className="text-ink-3">no film</span>
                  )}
                </td>
                {defending && sheet.sites.map((s, i) => <Guard key={s.label} site={s.label} choice={r.guards} index={i} />)}
                <td className="py-2 pr-3 tabular-nums">{r.operator ? percent(r.operator.options[0]!.p) : '–'}</td>
                <td className="py-2 whitespace-nowrap">{r.pistol ? `${capital(r.pistol.options[0]!.label)} ${percent(r.pistol.options[0]!.p)}` : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-ink-2 mt-2 text-[13px]">Operator: chance of holding it when the team has full buys. Where it is held from does not repeat, so we do not guess.</p>
    </section>
  )
}

function Guard({ choice, index, site }: { choice?: Choice; index: number; site: string }) {
  const o = choice?.options[index]
  if (!o) return <td className="text-ink-3 py-2 pr-1">–</td>
  return (
    <td className="py-1 pr-1">
      <span className="bg-sky-soft relative block min-w-14 overflow-hidden rounded-md px-1.5 py-1 text-[13px] tabular-nums">
        <span className="bg-sky/55 absolute inset-y-0 left-0" style={{ width: percent(o.p) }} />
        <span className="relative flex justify-between gap-1">
          <b className="font-bold">{site}</b>
          {percent(o.p)}
        </span>
      </span>
    </td>
  )
}
