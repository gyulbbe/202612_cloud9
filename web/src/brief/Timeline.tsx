import { useEffect, useRef, useState } from 'react'
import type { MapSheet, Score } from '../data/types'
import { onClock } from '../data/words'
import { PISTOL } from '../engine'
import { useLanguage } from '../language/Languages'
import type { Strong } from '../language/parts'
import { grade, knownRounds, type Habit, type SideRound } from './model'
import { RoundCell } from './RoundCell'

interface Props {
  rounds: SideRound[]
  /** How many of them have been played. */
  round: number
  onRound: (round: number) => void
  habits: Habit[]
  sheet: MapSheet
  team: string
  attacking: boolean
  /** Promise and outcome over all maps and both sides. */
  whole?: Score
  /** Our team, if this is the last match of theirs in the data. */
  latest?: string
}

const BEAT = 1100
const strong: Strong = (text) => <b className="font-extrabold">{text}</b>

/** From the evening before to the last round of the side. Dragging through it is replaying the match. */
export function Timeline({ rounds, round, onRound, habits, sheet, team, attacking, whole, latest }: Props) {
  const t = useLanguage().replay
  const [playing, setPlaying] = useState(false)
  const last = rounds.length

  useEffect(() => {
    if (!playing) return
    if (round >= last) {
      setPlaying(false)
      return
    }
    const timer = setTimeout(() => onRound(round + 1), BEAT)
    return () => clearTimeout(timer)
  }, [playing, round, last, onRound])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return
      if (e.key === 'ArrowRight') onRound(Math.min(last, round + 1))
      else if (e.key === 'ArrowLeft') onRound(Math.max(0, round - 1))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [round, last, onRound])

  // On a phone the rounds do not all fit. Keep the current one in the middle without moving the page.
  const strip = useRef<HTMLOListElement>(null)
  useEffect(() => {
    const cell = strip.current?.children[Math.max(0, round - 1)] as HTMLElement | undefined
    if (cell) strip.current!.scrollTo({ left: cell.offsetLeft - strip.current!.offsetLeft - (strip.current!.clientWidth - cell.clientWidth) / 2, behavior: 'smooth' })
  }, [round])

  const now = rounds[round - 1]
  const soFar = grade(habits, round)

  return (
    <div className="bg-cloud flex flex-col gap-2.5 rounded-2xl px-4 py-3 print:hidden">
      <div className="flex min-h-6 flex-wrap items-baseline justify-between gap-x-4 text-sm">
        <p>
          {now ? (
            t.round(
              {
                number: now.number,
                money: now.money === PISTOL ? undefined : now.money,
                site: now.site === undefined ? undefined : sheet.sites[now.site]!.label,
                clock: now.hitAt === undefined ? undefined : onClock(now.hitAt),
                won: now.won,
              },
              team,
              attacking,
            )
          ) : (
            <>
              <b className="font-semibold">{t.evening}</b>
              {latest && <span className="text-ink-2"> {t.latest(latest)}</span>}
            </>
          )}
        </p>
        {round > 0 && soFar.count > 0 && (
          <p className="text-[15px]">
            {t.score(Math.round(soFar.expected), soFar.seen, strong)}
            {round === last && !!whole?.expected && <span className="text-ink-2"> {t.whole(Math.round(whole.expected), whole.actual)}</span>}
          </p>
        )}
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (!playing && round >= last) onRound(0)
            setPlaying(!playing)
          }}
          className="bg-ink text-cloud grid size-9 shrink-0 place-items-center rounded-full"
          aria-label={playing ? t.pause : t.play}
        >
          <svg viewBox="0 0 16 16" className="size-4 fill-current" aria-hidden>
            {playing ? <path d="M3 2h4v12H3zM9 2h4v12H9z" /> : <path d="M4 1.5 14 8 4 14.5z" />}
          </svg>
        </button>
        <button
          type="button"
          aria-pressed={round === 0}
          onClick={() => onRound(0)}
          className={`h-9 shrink-0 rounded-lg px-3 text-sm font-semibold ${round === 0 ? 'bg-ink text-cloud' : 'bg-sky-soft hover:bg-sky/40'}`}
        >
          {t.before}
        </button>
        <ol ref={strip} className="grid flex-1 auto-cols-[minmax(30px,1fr)] grid-flow-col gap-1 overflow-x-auto">
          {Array.from({ length: knownRounds(round, last) }, (_, i) => {
            const number = rounds[i]?.number ?? rounds[0]!.number + i
            const over = i < round ? rounds[i] : undefined
            const seen = over && habits.filter((h) => h.kind === 'own' && h.spot.actual?.[i] === '1').length
            return (
              <li key={number}>
                <RoundCell
                  number={number}
                  label={over ? t.cell(number, team, over.won, seen!) : t.ahead(number)}
                  seen={seen}
                  past={i < round}
                  now={round === i + 1}
                  // The match can be over before this round.
                  onClick={() => onRound(Math.min(last, i + 1))}
                />
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
