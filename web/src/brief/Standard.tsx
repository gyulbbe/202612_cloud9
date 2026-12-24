import type { Default } from '../data/types'
import { abilityLingo, agentName, percent, placeLine } from '../data/words'

/** Nothing on this team, so this is what the average one does. */
export function Standard({ rows, map }: { rows: Default[]; map: string }) {
  const agents = [...new Set(rows.map((r) => r.agent))]
  return (
    <section className="mt-6 break-inside-avoid">
      <h2 className="text-xl font-extrabold">What an average team does on {map}</h2>
      {agents.map((agent) => (
        <div key={agent} className="mt-3 text-sm">
          <p>
            <b className="font-bold">If they bring {agentName(agent)}</b> <span className="text-ink-2">as {percent(rows.find((r) => r.agent === agent)!.picked)} of line-ups do</span>
          </p>
          <ul className="mt-1">
            {rows.map(
              (r, i) =>
                r.agent === agent && (
                  <li key={i} className="flex items-center gap-3 py-1">
                    <span className="border-ink grid size-6 shrink-0 place-items-center rounded-full border-2 border-dashed text-xs font-extrabold">{i + 1}</span>
                    <span className="grow">
                      {abilityLingo(r.what)} {placeLine(r.what, r.place)}
                    </span>
                    <span className="tabular-nums">{percent(r.rate)} of rounds</span>
                  </li>
                ),
            )}
          </ul>
        </div>
      ))}
    </section>
  )
}
