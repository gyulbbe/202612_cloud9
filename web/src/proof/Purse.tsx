import type { MoneyRecord } from '../data/types'
import { capital, percent } from '../data/words'
import { MONEY } from '../engine'
import { Legend } from './Chart'

/** The same habits in four kinds of rounds: what we say once we know the money, and what happened. */
export function Purse({ money }: { money: MoneyRecord[] }) {
  const top = Math.max(...money.flatMap((m) => [m.knowing, m.was]))
  return (
    <>
      <Legend
        items={[
          { name: 'We say, knowing the money', swatch: 'bg-echo' },
          { name: 'It happened', swatch: 'bg-ink-3' },
        ]}
      />
      <table className="w-full max-w-3xl">
        <thead>
          <tr className="text-ink-2 text-left text-[13px]">
            <th className="py-1.5 font-medium">Round</th>
            <td />
            <th className="py-1.5 pl-3 text-right font-medium">We say</th>
            <th className="py-1.5 pl-3 text-right font-medium">It happened</th>
            <th className="hidden py-1.5 pl-3 text-right font-medium sm:table-cell">Rounds</th>
          </tr>
        </thead>
        <tbody>
          {money.map((m, i) => (
            <tr key={m.money} className="border-line border-t">
              <th scope="row" className="py-2.5 pr-4 text-left font-bold whitespace-nowrap">
                {capital(MONEY[i]!)}
              </th>
              <td className="w-full py-2.5">
                <Bar share={m.knowing / top} look="bg-echo" />
                <Bar share={m.was / top} look="bg-ink-3 mt-0.5" />
              </td>
              <td className="pl-3 text-right text-lg tabular-nums">{percent(m.knowing)}</td>
              <td className="pl-3 text-right text-lg font-bold tabular-nums">{percent(m.was)}</td>
              <td className="hidden pl-3 text-right tabular-nums sm:table-cell">{m.rounds.toLocaleString('en')}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-ink-2 mt-3 max-w-3xl text-sm">
        Equipment of the whole team, by the lines that VLR.gg draws: an eco is below 10,000 credits, a half buy below 18,000. For any round the briefs said {percent(money[0]!.said)} on average.
      </p>
    </>
  )
}

const Bar = ({ share, look }: { share: number; look: string }) => <span aria-hidden className={`block h-[9px] min-w-0.5 rounded-r-[4px] ${look}`} style={{ width: `${share * 100}%` }} />
