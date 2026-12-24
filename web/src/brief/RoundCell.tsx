interface Props {
  number: number
  label: string
  /** Habits seen in this round. */
  seen: number
  /** Something is known about this round. */
  past: boolean
  /** The round on screen. */
  now: boolean
  onClick: () => void
}

/** One round of a side: its number, over a bar for how much of what we expected was seen. */
export function RoundCell({ number, label, seen, past, now, onClick }: Props) {
  return (
    <button
      type="button"
      aria-pressed={now}
      aria-label={label}
      onClick={onClick}
      className={`flex h-9 w-full flex-col items-center justify-center rounded-lg text-sm font-semibold tabular-nums ${
        now ? 'bg-ink text-cloud' : past ? 'bg-sky/45' : 'bg-sky-soft hover:bg-sky/40'
      }`}
    >
      {number}
      <span className={`mt-0.5 h-1 rounded-full ${past ? 'bg-echo' : 'bg-transparent'}`} style={{ width: `${Math.min(24, seen * 5)}px` }} />
    </button>
  )
}
