import { useCallback, useMemo, useState } from 'react'

const ROUNDS = 12
const BLANK = '.'.repeat(ROUNDS)

/** What a coach ticked off during a match, kept on this device. */
export interface Marks {
  of: (key: string) => string
  /** Rounds that have been marked either way, in order. */
  known: (key: string) => string
  turn: (key: string, round: number) => void
  clear: () => void
  any: boolean
}

type Sheet = Record<string, string>

function read(id: string): Sheet {
  try {
    return JSON.parse(localStorage.getItem(id) ?? '{}') as Sheet
  } catch {
    return {}
  }
}

export function useMarks(match: string): Marks {
  const id = `dejavu/live/${match}`
  const [state, setState] = useState(() => ({ id, sheet: read(id) }))
  const sheet = state.id === id ? state.sheet : read(id)
  if (state.id !== id) setState({ id, sheet })

  const save = useCallback(
    (next: Sheet) => {
      setState({ id, sheet: next })
      try {
        localStorage.setItem(id, JSON.stringify(next))
      } catch {
        // Private windows may refuse to store anything; the marks still work until the tab closes.
      }
    },
    [id],
  )

  return useMemo<Marks>(
    () => ({
      of: (key) => sheet[key] ?? BLANK,
      known: (key) => (sheet[key] ?? '').replaceAll('.', ''),
      turn: (key, round) => {
        const now = [...(sheet[key] ?? BLANK)]
        now[round] = now[round] === '.' ? '1' : now[round] === '1' ? '0' : '.'
        save({ ...sheet, [key]: now.join('') })
      },
      clear: () => save({}),
      any: Object.values(sheet).some((r) => /[01]/.test(r)),
    }),
    [sheet, save],
  )
}
