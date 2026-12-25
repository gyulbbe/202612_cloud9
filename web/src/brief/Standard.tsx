import type { Default } from '../data/types'
import { useLanguage } from '../language/Languages'

/** Nothing on this team, so this is what the average one does. */
export function Standard({ rows, map }: { rows: Default[]; map: string }) {
  const t = useLanguage().standard
  const agents = [...new Set(rows.map((r) => r.agent))]
  return (
    <section className="mt-6 break-inside-avoid">
      <h2 className="text-xl font-extrabold">{t.title(map)}</h2>
      {agents.map((agent) => (
        <div key={agent} className="mt-3 text-sm">
          <p>
            <b className="font-bold">{t.bring(agent)}</b> <span className="text-ink-2">{t.picked(rows.find((r) => r.agent === agent)!.picked)}</span>
          </p>
          <ul className="mt-1">
            {rows.map(
              (r, i) =>
                r.agent === agent && (
                  <li key={i} className="flex items-center gap-3 py-1">
                    <span className="border-ink grid size-6 shrink-0 place-items-center rounded-full border-2 border-dashed text-xs font-extrabold">{i + 1}</span>
                    <span className="grow">{t.does(r.what, r.place)}</span>
                    <span className="tabular-nums">{t.rate(r.rate)}</span>
                  </li>
                ),
            )}
          </ul>
        </div>
      ))}
    </section>
  )
}
