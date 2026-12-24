import { useEffect, useRef, useState } from 'react'
import { count } from '../data/words'
import type { LiveForecast } from '../engine'
import { HALF, type Mark, type Marks } from './live'
import { whereOf, type Habit } from './model'
import { NumberMark } from './NumberMark'
import { RoundCell } from './RoundCell'

interface Props {
  /** The numbered ones. */
  habits: Habit[]
  forecasts: Map<string, LiveForecast>
  marks: Marks
  /** This is our own team. */
  ours: boolean
  onActive: (key: string | null) => void
}

/** Where a coach says, round by round, what just happened. All of it fits on the screen of a phone. */
export function Tracker({ habits, forecasts, marks, ours, onActive }: Props) {
  const [round, setRound] = useState<number>()
  const said = (i: number) => habits.map((h) => marks.of(h.key)[i])
  // On a phone the questions open below the edge of the screen.
  const card = useRef<HTMLElement>(null)
  useEffect(() => {
    if (round !== undefined) card.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [round])

  return (
    <section ref={card} aria-label="During the match" className="bg-cloud flex scroll-my-3 flex-col gap-2.5 rounded-2xl px-4 py-3 print:hidden">
      <div className="flex min-h-6 items-baseline justify-between gap-x-4 text-sm">
        <p>
          <b className="font-semibold">{round === undefined ? 'Match on?' : `Round ${round + 1}: did ${ours ? 'we' : 'they'} do it?`}</b>
          {round === undefined && <span className="text-ink-2"> After a round, tap its number and say what {ours ? 'we' : 'they'} did. The forecast follows.</span>}
        </p>
        {marks.any && (
          <button type="button" onClick={marks.clear} className="shrink-0 font-semibold underline">
            Clear all
          </button>
        )}
      </div>
      <ol className="grid grid-cols-6 gap-1 sm:grid-cols-12 lg:order-last">
        {Array.from({ length: HALF }, (_, i) => {
          const seen = said(i).filter((m) => m === '1').length
          const past = said(i).some((m) => m !== '.')
          return (
            <li key={i}>
              <RoundCell
                number={i + 1}
                label={`Round ${i + 1}, ${past ? `${count(seen, 'habit')} seen` : 'nothing said yet'}`}
                seen={seen}
                past={past}
                now={round === i}
                onClick={() => setRound(round === i ? undefined : i)}
              />
            </li>
          )
        })}
      </ol>
      {round !== undefined && (
        <ul className="animate-rise @container grid gap-x-8 gap-y-1 sm:grid-cols-2">
          {habits.map((h) => (
            <li key={h.key} onPointerEnter={() => onActive(h.key)} onPointerLeave={() => onActive(null)} className="flex min-h-10 items-center gap-2.5">
              <NumberMark number={h.number} forecast={forecasts.get(h.key)!} look="size-6 border-2 text-xs" />
              <span className="min-w-0 flex-1 text-sm leading-tight">
                <b className="font-bold">{h.who}</b> {h.what} {whereOf(h)}
              </span>
              <b className="font-extrabold tabular-nums">{forecasts.get(h.key)!.percent}%</b>
              <Answer habit={h} round={round} mark={marks.of(h.key)[round] as Mark} set={(mark) => marks.set(h.key, round, mark)} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Yes or no. The same button again takes it back. */
function Answer({ habit, round, mark, set }: { habit: Habit; round: number; mark: Mark; set: (mark: Mark) => void }) {
  const button = (own: Mark, text: string, pressed: string) => (
    <button
      type="button"
      aria-pressed={mark === own}
      aria-label={`Round ${round + 1}, ${habit.who}, ${habit.what}: ${text}`}
      onClick={() => set(mark === own ? '.' : own)}
      className={`h-9 w-11 rounded-lg text-sm font-semibold ${mark === own ? pressed : 'bg-sky-soft hover:bg-sky/40'}`}
    >
      {text}
    </button>
  )
  return (
    <span className="flex shrink-0 gap-1">
      {button('1', 'Yes', 'bg-echo-deep text-cloud')}
      {button('0', 'No', 'bg-ink-2 text-cloud')}
    </span>
  )
}
