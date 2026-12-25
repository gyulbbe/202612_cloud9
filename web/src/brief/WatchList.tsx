import type { RefObject } from 'react'
import { onClock } from '../data/words'
import type { LiveForecast } from '../engine'
import { useLanguage } from '../language/Languages'
import type { Versus } from './HabitList'
import { NumberMark } from './NumberMark'
import type { Clip } from './watch'

interface Props {
  clips: Clip[]
  /** How many there were to choose from. */
  of: number
  forecasts: Map<string, LiveForecast>
  versus: Versus
  /** This is our own team, so the others are watching. */
  ours: boolean
  onActive: (...keys: string[]) => void
  at: RefObject<HTMLElement | null>
}

/** What to do with the evening: the few rounds on the VOD that show most of the brief. */
export function WatchList({ clips, of, forecasts, versus, ours, onActive, at }: Props) {
  const t = useLanguage()
  if (!clips.length) return null
  return (
    <section ref={at} className="@container mt-6 scroll-mt-5 break-inside-avoid">
      <h2 className="text-xl font-extrabold">{t.watch.title(ours)}</h2>
      <p className="text-ink-2 text-sm">{of > clips.length ? t.watch.from(of, ours) : t.watch.all(ours)}</p>
      <table className="mt-1 w-full text-[15px]">
        <thead>
          <tr className="text-ink-2 text-left text-[13px]">
            <th className="py-1 pr-1.5 font-medium @min-[320px]:pr-3">{t.watch.match}</th>
            <th className="py-1 pr-1.5 font-medium @min-[320px]:pr-3 @min-[440px]:w-[14%]">{t.watch.round}</th>
            <th className="py-1 pr-1.5 font-medium @min-[320px]:pr-3 @min-[440px]:w-[28%]">{t.watch.habits}</th>
            <th className="py-1 font-medium @min-[440px]:w-[20%]">{t.watch.attack}</th>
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
                <th scope="rowgroup" rowSpan={clips.filter((o) => o.match === c.match).length} className="bg-cloud py-1.5 pr-1.5 text-left align-top font-normal @min-[320px]:pr-3">
                  <span className="@min-[320px]:whitespace-nowrap">{t.date(c.match.date)}</span> <span className="text-ink-2 block text-sm">{versus(c.match.teams, c.team)}</span>
                </th>
              )}
              <td className="py-1.5 pr-1.5 font-bold tabular-nums @min-[320px]:pr-3">{c.round}</td>
              <td className="py-1.5 pr-1.5 @min-[320px]:pr-3">
                <span className="flex gap-1">
                  {c.habits.map((h) => (
                    <NumberMark key={h.key} number={h.number} forecast={forecasts.get(h.key)!} look="size-[22px] border-2 text-xs" />
                  ))}
                </span>
              </td>
              <td className="py-1.5 whitespace-nowrap">{c.hit === undefined ? t.watch.noSite : t.watch.hit(c.end.toUpperCase(), onClock(c.hit))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
