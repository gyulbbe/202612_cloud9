import { useEffect, useRef, useState } from 'react'
import type { LiveForecast } from '../engine'
import { useLanguage } from '../language/Languages'
import type { Mark, Marks } from './live'
import type { Doubt, Habit } from './model'
import { NumberMark } from './NumberMark'
import { RoundCell } from './RoundCell'

interface Props {
  /** The numbered ones that can still happen. */
  habits: Habit[]
  forecasts: Map<string, LiveForecast>
  marks: Marks
  /** Agents the brief hangs on, and the answers so far, in place of a first round. */
  doubts: Doubt[]
  picks: Marks
  /** This is our own team. */
  ours: boolean
  onActive: (...keys: string[]) => void
}

/** Where the answer to "did they pick it?" is kept. */
export const pickKey = ({ player, agent }: { player: string; agent?: string }) => `${player}/${agent}`

/** Where a coach says, round by round, what just happened. All of it fits on the screen of a phone. */
export function Tracker({ habits, forecasts, marks, doubts, picks, ours, onActive }: Props) {
  const t = useLanguage()
  const [round, setRound] = useState<number>()
  const said = (i: number) => habits.map((h) => marks.of(h.key)[i])
  const isPast = (i: number) => said(i).some((m) => m !== '.')
  /** With the round of overtime that is being talked about. */
  const cells = Math.max(marks.rounds, (round ?? 0) + 1)
  // On a phone the questions open below the edge of the screen.
  const card = useRef<HTMLElement>(null)
  useEffect(() => {
    if (round !== undefined) card.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [round])

  const onward = round !== undefined && (
    <Onward
      round={round}
      open={habits.filter((h) => marks.of(h.key)[round] === '.').map((h) => h.key)}
      all={habits.length}
      last={round + 1 >= marks.rounds}
      onRest={(keys) => marks.set(round, '0', ...keys)}
      onRound={setRound}
    />
  )

  return (
    <section ref={card} aria-label={t.live.label} className="bg-cloud flex scroll-my-3 flex-col gap-2.5 rounded-2xl px-4 py-3 print:hidden">
      <div className="flex min-h-6 items-center gap-x-4 text-sm">
        <p className="flex-1">
          <b className="font-semibold">{round === undefined ? t.live.start : t.live.ask(round + 1, ours)}</b>
          {round === undefined && <span className="text-ink-2"> {t.live.how(ours)}</span>}
        </p>
        <div className="hidden lg:block">{onward}</div>
        {(marks.any || picks.any) && (
          <button
            type="button"
            onClick={() => {
              marks.clear()
              picks.clear()
              setRound(undefined)
            }}
            className="shrink-0 font-semibold underline"
          >
            {t.live.clear}
          </button>
        )}
      </div>
      {round === undefined && doubts.length > 0 && (
        <ul className="grid gap-x-8 gap-y-1 sm:grid-cols-2">
          {doubts.map((d) => (
            <li key={pickKey(d)} className="flex min-h-10 items-center gap-2.5 text-sm leading-tight">
              <span className="min-w-0 flex-1">
                {t.live.picked(<b className="font-bold">{d.who}</b>, d.agent)} <span className="text-ink-2 whitespace-nowrap">{t.live.likely(d.pick)}</span>
              </span>
              <Answer about={t.live.pickedLabel(d.who, d.agent)} mark={picks.of(pickKey(d))[0] as Mark} set={(mark) => picks.set(0, mark, pickKey(d))} />
            </li>
          ))}
        </ul>
      )}
      <ol className="grid grid-cols-6 gap-1 sm:grid-cols-12 lg:order-last lg:grid-cols-none lg:grid-flow-col lg:auto-cols-fr">
        {Array.from({ length: cells }, (_, i) => {
          const seen = said(i).filter((m) => m === '1').length
          const past = isPast(i)
          return (
            <li key={i}>
              <RoundCell
                number={i + 1}
                label={past ? t.live.seen(i + 1, seen) : t.live.unsaid(i + 1)}
                seen={seen}
                past={past}
                now={round === i}
                onClick={() => setRound(round === i ? undefined : i)}
              />
            </li>
          )
        })}
        {isPast(cells - 1) && (
          <li>
            <RoundCell number="+" label={t.live.overtime} onClick={() => setRound(cells)} />
          </li>
        )}
      </ol>
      {round !== undefined && (
        <div key={round} className="animate-rise">
          <ul className="@container grid gap-x-8 gap-y-1 sm:grid-cols-2">
            {habits.map((h) => (
              <li key={h.key} onPointerEnter={() => onActive(h.key)} onPointerLeave={() => onActive()} className="flex min-h-10 items-center gap-2.5">
                <NumberMark number={h.number} forecast={forecasts.get(h.key)!} look="size-6 border-2 text-xs" />
                <span className="min-w-0 flex-1 text-sm leading-tight">
                  <b className="font-bold">{h.who}</b> {t.habit.full(h.spot)}
                </span>
                <b className="font-extrabold tabular-nums">{forecasts.get(h.key)!.percent}%</b>
                <Answer about={t.live.habit(round + 1, h.who, h.spot)} mark={marks.of(h.key)[round] as Mark} set={(mark) => marks.set(round, mark, h.key)} />
              </li>
            ))}
          </ul>
          <div className="mt-2 lg:hidden">{onward}</div>
        </div>
      )}
    </section>
  )
}

interface OnwardProps {
  round: number
  /** Habits nobody has said anything about in this round. */
  open: string[]
  all: number
  /** Whether there is another round, only the coach knows. */
  last: boolean
  onRest: (keys: string[]) => void
  onRound: (round?: number) => void
}

/** Most rounds show one habit or none. So one tap says no to the rest and moves on. */
function Onward({ round, open, all, last, onRest, onRound }: OnwardProps) {
  const t = useLanguage().live
  const no = open.length === 0 ? undefined : open.length === all ? t.none : t.rest
  return (
    <button
      type="button"
      onClick={() => {
        if (open.length) onRest(open)
        onRound(last ? undefined : round + 1)
      }}
      className="bg-ink text-cloud h-10 w-full rounded-lg px-5 text-sm font-semibold sm:w-auto lg:h-8 lg:px-4"
    >
      {last ? (no ?? t.done) : no ? t.andOn(no, round + 2) : t.onward(round + 2)}
    </button>
  )
}

/** Yes or no. The same button again takes it back. */
function Answer({ about, mark, set }: { about: string; mark: Mark; set: (mark: Mark) => void }) {
  const t = useLanguage().live
  const button = (own: Mark, text: string, pressed: string) => (
    <button
      type="button"
      aria-pressed={mark === own}
      aria-label={`${about}: ${text}`}
      onClick={() => set(mark === own ? '.' : own)}
      className={`h-9 w-11 rounded-lg ko:w-14 text-sm font-semibold ${mark === own ? pressed : 'bg-sky-soft hover:bg-sky/40'}`}
    >
      {text}
    </button>
  )
  return (
    <span className="flex shrink-0 gap-1">
      {button('1', t.yes, 'bg-echo-deep text-cloud')}
      {button('0', t.no, 'bg-ink-2 text-cloud')}
    </span>
  )
}
