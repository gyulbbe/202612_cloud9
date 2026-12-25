import type { MoneyRecord } from '../data/types'
import { capital, percent } from '../data/words'
import { useLanguage } from '../language/Languages'
import { Legend } from './Chart'

/** The same habits in four kinds of rounds: what we say once we know the money, and what happened. */
export function Purse({ money }: { money: MoneyRecord[] }) {
  const t = useLanguage()
  const { happened, purse } = t.proof
  const top = Math.max(...money.flatMap((m) => [m.knowing, m.was]))
  return (
    <>
      <Legend
        items={[
          { name: purse.knowing, swatch: 'bg-echo' },
          { name: happened, swatch: 'bg-ink-3' },
        ]}
      />
      <table className="w-full max-w-3xl">
        <thead>
          <tr className="text-ink-2 text-left text-[13px]">
            <th className="py-1.5 font-medium">{purse.round}</th>
            <td />
            <th className="py-1.5 pl-3 text-right font-medium">{purse.say}</th>
            <th className="py-1.5 pl-3 text-right font-medium">{happened}</th>
            <th className="hidden py-1.5 pl-3 text-right font-medium sm:table-cell">{purse.rounds}</th>
          </tr>
        </thead>
        <tbody>
          {money.map((m, i) => (
            <tr key={m.money} className="border-line border-t">
              <th scope="row" className="py-2.5 pr-4 text-left font-bold whitespace-nowrap">
                {capital(t.money[i]!)}
              </th>
              <td className="w-full py-2.5">
                <Bar share={m.knowing / top} look="bg-echo" />
                <Bar share={m.was / top} look="bg-ink-3 mt-0.5" />
              </td>
              <td className="pl-3 text-right text-lg tabular-nums">{percent(m.knowing)}</td>
              <td className="pl-3 text-right text-lg font-bold tabular-nums">{percent(m.was)}</td>
              <td className="hidden pl-3 text-right tabular-nums sm:table-cell">{t.number(m.rounds)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-ink-2 mt-3 max-w-3xl text-sm">{purse.note(money[0]!.said)}</p>
    </>
  )
}

const Bar = ({ share, look }: { share: number; look: string }) => <span aria-hidden className={`block h-[9px] min-w-0.5 rounded-r-[4px] ${look}`} style={{ width: `${share * 100}%` }} />
