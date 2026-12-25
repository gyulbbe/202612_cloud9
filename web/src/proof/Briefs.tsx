import type { Index, Score } from '../data/types'
import { useLanguage } from '../language/Languages'
import { Legend } from './Chart'

/** Every graded brief: how many times we said they would do it, and how many times they did. */
export function Briefs({ scores, index }: { scores: Score[]; index: Index }) {
  const t = useLanguage()
  const { said, did, briefs } = t.proof
  const top = Math.max(...scores.flatMap((s) => [s.expected, s.actual]))
  const date = (s: Score) => index.fixtures.find((f) => f.id === s.match)!.date
  return (
    <>
      <Legend
        items={[
          { name: said, swatch: 'bg-echo' },
          { name: did, swatch: 'bg-ink-3' },
        ]}
      />
      <table className="w-full max-w-3xl">
        <thead>
          <tr className="text-ink-2 text-left text-[13px]">
            <th className="py-1.5 font-medium">{briefs.opponent}</th>
            <td />
            <th className="py-1.5 pl-3 text-right font-medium">{said}</th>
            <th className="py-1.5 pl-3 text-right font-medium">{did}</th>
          </tr>
        </thead>
        <tbody>
          {scores
            .toSorted((a, b) => b.expected - a.expected)
            .map((s) => (
              <tr key={s.match} className="border-line border-t">
                <th scope="row" className="py-1.5 pr-4 text-left leading-tight font-normal whitespace-nowrap">
                  <a href={`#/brief/${s.match}/${s.team}`} className="font-bold underline decoration-1 underline-offset-3 hover:decoration-2">
                    {index.names[s.team]}
                  </a>
                  <span className="text-ink-2 block text-[13px]">{t.date(date(s))}</span>
                </th>
                <td className="w-full py-1.5">
                  <Bar share={s.expected / top} look="bg-echo" />
                  <Bar share={s.actual / top} look="bg-ink-3 mt-0.5" />
                </td>
                <td className="pl-3 text-right text-lg tabular-nums">{Math.round(s.expected)}</td>
                <td className="pl-3 text-right text-lg font-bold tabular-nums">{s.actual}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </>
  )
}

const Bar = ({ share, look }: { share: number; look: string }) => <span aria-hidden className={`block h-[9px] min-w-0.5 rounded-r-[4px] ${look}`} style={{ width: `${share * 100}%` }} />
