import { useState } from 'react'
import type { Practice } from '../data/types'
import { useLanguage } from '../language/Languages'
import { Segmented } from '../ui/Segmented'

/** Most people miss an order now and then. */
export const USUAL = 0.7

/** What five friends show who do this share of their orders. */
export const shownBy = (practice: Practice, rounds: number, done: number) => practice.sizes.find((s) => s.rounds === rounds)!.standIns.find((s) => s.partners === 5)!.met[practice.done.indexOf(done)]!

/** How much of the opponent's next match somebody has met before, by how they spent the evening. */
export function Evenings({ practice }: { practice: Practice }) {
  const t = useLanguage()
  const { evenings } = t.proof
  const [rounds, setRounds] = useState(practice.sizes[0]!.rounds)
  const size = practice.sizes.find((s) => s.rounds === rounds)!
  const rows = [
    { name: evenings.any, met: size.any.met, look: 'bg-ink-3' },
    { name: evenings.similar, met: size.similar.met, look: 'bg-ink-3' },
    { name: evenings.best, met: size.best.met, look: 'bg-ink-3' },
    ...[USUAL, 1].map((done) => ({ name: evenings.friends(done), met: shownBy(practice, rounds, done), look: 'bg-you' })),
    { name: evenings.film, met: practice.film, look: 'bg-line' },
  ]
  return (
    <>
      <Segmented label={evenings.length} value={`${rounds}`} options={practice.sizes.map((s) => ({ value: `${s.rounds}`, label: evenings.rounds(s.rounds) }))} onChange={(v) => setRounds(+v)} />
      <table className="mt-6 w-full max-w-3xl">
        <thead className="sr-only">
          <tr>
            <th>{evenings.evening}</th>
            <th>{evenings.met}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map(({ name, met, look }) => (
            <tr key={name} className="border-line border-t">
              <th scope="row" className="py-2.5 pr-4 text-left font-bold">
                {name}
                <span aria-hidden className={`mt-1.5 block h-3 rounded-r-[4px] transition-[width] duration-300 ${look}`} style={{ width: `${(met / practice.film) * 100}%` }} />
              </th>
              <td className="pl-3 text-right align-bottom text-lg font-bold tabular-nums">{(met * 100).toFixed(1)}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-ink-2 mt-3 max-w-3xl text-sm">{evenings.note(size.overSimilar, size.overBest)}</p>
    </>
  )
}
