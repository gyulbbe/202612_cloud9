import { useCallback, useMemo, useState } from 'react'

/** Rounds of a side before anybody knows whether there is overtime. */
export const HALF = 12
const BLANK = '.'.repeat(HALF)

/** Seen, not seen, or nothing said. */
export type Mark = '1' | '0' | '.'

/** What a coach saw during a match, kept on this device. */
export interface Marks {
  /** One [Mark] per round. */
  of: (key: string) => string
  set: (round: number, mark: Mark, ...keys: string[]) => void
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
      set: (round, mark, ...keys) => save({ ...sheet, ...Object.fromEntries(keys.map((key) => [key, [...(sheet[key] ?? BLANK)].with(round, mark).join('')])) }),
      clear: () => save({}),
      any: Object.values(sheet).some((r) => /[01]/.test(r)),
    }),
    [sheet, save],
  )
}
