import type { RefObject } from 'react'
import { longDate } from '../data/words'
import type { LiveForecast } from '../engine'
import type { Versus } from './HabitList'
import { NumberMark } from './NumberMark'
import type { Clip } from './watch'

interface Props {
  clips: Clip[]
  forecasts: Map<string, LiveForecast>
  versus: Versus
  /** This is our own team, so the others are watching. */
  ours: boolean
  onActive: (...keys: string[]) => void
  at: RefObject<HTMLElement | null>
}

/** What to do with the evening: the few rounds on the VOD that show most of the brief. */
export function WatchList({ clips, forecasts, versus, ours, onActive, at }: Props) {
  if (!clips.length) return null
  return (
    <section ref={at} className="mt-6 scroll-mt-5">
      <h2 className="text-xl font-extrabold">{ours ? 'What they will watch' : 'Watch these first'}</h2>
      <p className="text-ink-2 text-sm">Rounds {ours ? 'we' : 'they'} lost with these habits on the map.</p>
      <table className="mt-1 w-full text-[15px]">
        <thead>
          <tr className="text-ink-2 text-left text-[13px]">
            <th className="py-1 pr-3 font-medium">Match</th>
            <th className="py-1 pr-3 font-medium sm:w-[14%]">Round</th>
            <th className="py-1 pr-3 font-medium sm:w-[28%]">Habits</th>
            <th className="py-1 font-medium sm:w-[20%]">Attack</th>
          </tr>
        </thead>
        <tbody>
          {clips.map((c, i) => (
            <tr
              key={`${c.match.id}/${c.round}`}
              onPointerEnter={() => onActive(...c.habits.map((h) => h.key))}
              onPointerLeave={() => onActive()}
              className={`hover:bg-sky-soft/60 ${c.match === clips[i - 1]?.match ? '' : 'border-line border-t'}`}
            >
              {c.match !== clips[i - 1]?.match && (
                <th scope="rowgroup" rowSpan={clips.filter((o) => o.match === c.match).length} className="bg-cloud py-1.5 pr-3 text-left align-top font-normal">
                  {longDate(c.match.date)} <span className="text-ink-2 block text-sm">{versus(c.match.teams, c.team)}</span>
                </th>
              )}
              <td className="py-1.5 pr-3 font-bold tabular-nums">{c.round}</td>
              <td className="py-1.5 pr-3">
                <span className="flex gap-1">
                  {c.habits.map((h) => (
                    <NumberMark key={h.key} number={h.number} forecast={forecasts.get(h.key)!} look="size-[22px] border-2 text-xs" />
                  ))}
                </span>
              </td>
              <td className="py-1.5 whitespace-nowrap">{c.hit === undefined ? 'no site' : `${c.end.toUpperCase()} after ${c.hit} s`}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
