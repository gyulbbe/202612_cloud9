import { useEffect, useRef, useState } from 'react'
import type { MapSheet, Score } from '../data/types'
import { count } from '../data/words'
import { MONEY, PISTOL } from '../engine'
import { grade, type Habit, type SideRound } from './model'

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

/** From the evening before to the last round of the side. Dragging through it is replaying the match. */
export function Timeline({ rounds, round, onRound, habits, sheet, team, attacking, whole, latest }: Props) {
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
            sentence(now, sheet, team, attacking)
          ) : (
            <>
              <b className="font-semibold">The evening before. Nothing below has happened yet.</b>
              {latest && <span className="text-ink-2"> {latest}’s latest match in the data.</span>}
            </>
          )}
        </p>
        {round > 0 && soFar.count > 0 && (
          <p className="text-[15px]">
            We said <b className="font-extrabold">{Math.round(soFar.expected)}</b>, they did it <b className="font-extrabold">{soFar.seen}</b> times
            {round === last && !!whole?.expected && (
              <span className="text-ink-2">
                {' '}
                · whole match {Math.round(whole.expected)} and {whole.actual}
              </span>
            )}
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
          aria-label={playing ? 'Pause' : 'Play the rounds'}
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
          Before
        </button>
        <ol ref={strip} className="grid flex-1 auto-cols-[minmax(30px,1fr)] grid-flow-col gap-1 overflow-x-auto">
          {rounds.map((r, i) => {
            const seen = habits.filter((h) => h.kind === 'own' && h.spot.actual?.[i] === '1').length
            const past = i < round
            return (
              <li key={r.number}>
                <button
                  type="button"
                  aria-pressed={round === i + 1}
                  aria-label={`Round ${r.number}, ${team} ${r.won ? 'won' : 'lost'}, ${count(seen, 'habit')} seen`}
                  onClick={() => onRound(i + 1)}
                  className={`flex h-9 w-full flex-col items-center justify-center rounded-lg text-sm font-semibold tabular-nums ${
                    round === i + 1 ? 'bg-ink text-cloud' : past ? 'bg-sky/45' : 'bg-sky-soft hover:bg-sky/40'
                  }`}
                >
                  {r.number}
                  <span className={`mt-0.5 h-1 rounded-full ${past ? 'bg-echo' : 'bg-transparent'}`} style={{ width: `${Math.min(24, seen * 5)}px` }} />
                </button>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}

function sentence(r: SideRound, sheet: MapSheet, team: string, attacking: boolean): string {
  const attackers = attacking ? team : 'The attack'
  const where = r.site === undefined ? `${attackers} never got onto a site` : `${attackers} went ${sheet.sites[r.site]!.label}`
  const when = r.hitAt === undefined || r.site === undefined ? '' : ` at ${Math.floor(r.hitAt / 60)}:${String(r.hitAt % 60).padStart(2, '0')}`
  const money = r.money === PISTOL ? 'pistol' : `${team} ${MONEY[r.money]}`
  return `Round ${r.number}, ${money}: ${where}${when}. ${team} ${r.won ? 'won' : 'lost'} it.`
}
