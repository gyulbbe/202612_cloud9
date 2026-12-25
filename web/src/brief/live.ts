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
const EMPTY: Marks = { of: () => BLANK, set: () => {}, clear: () => {}, any: false }

function read(id: string): Sheet {
  try {
    return JSON.parse(localStorage.getItem(id) ?? '{}') as Sheet
  } catch {
    return {}
  }
}

export function marksFor(sheet: Sheet, save: (next: Sheet) => void, enabled: boolean): Marks {
  if (!enabled) return EMPTY
  return {
    of: (key) => sheet[key] ?? BLANK,
    set: (round, mark, ...keys) => save({ ...sheet, ...Object.fromEntries(keys.map((key) => [key, [...(sheet[key] ?? BLANK)].with(round, mark).join('')])) }),
    clear: () => save({}),
    any: Object.values(sheet).some((r) => /[01]/.test(r)),
  }
}

export function useMarks(match: string, enabled = true): Marks {
  const id = `dejavu/live/${match}`
  const [state, setState] = useState(() => ({ id, enabled, sheet: enabled ? read(id) : {} }))
  const sheet = enabled ? (state.id === id && state.enabled ? state.sheet : read(id)) : {}
  if (enabled && (state.id !== id || !state.enabled)) setState({ id, enabled, sheet })

  const save = useCallback(
    (next: Sheet) => {
      if (!enabled) return
      setState({ id, enabled, sheet: next })
      try {
        localStorage.setItem(id, JSON.stringify(next))
      } catch {
        // Private windows may refuse to store anything; the marks still work until the tab closes.
      }
    },
    [id, enabled],
  )

  return useMemo(() => marksFor(sheet, save, enabled), [enabled, sheet, save])
}
