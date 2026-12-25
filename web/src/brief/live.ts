import { useCallback, useMemo, useState } from 'react'

/** Rounds of a side before anybody knows whether there is overtime. */
export const HALF = 12

/** Seen, not seen, or nothing said. */
export type Mark = '1' | '0' | '.'

/** What a coach saw during a match, kept on this device. */
export interface Marks {
  /** One [Mark] per round, and one for the round that may come after them. */
  of: (key: string) => string
  /** How many rounds the side has, as far as we know. */
  rounds: number
  set: (round: number, mark: Mark, ...keys: string[]) => void
  clear: () => void
  any: boolean
}

type Sheet = Record<string, string>

/** Nobody can say how long overtime takes, so it is as long as somebody has said something about it. */
export const roundsIn = (sheet: Sheet) => Math.max(HALF, ...Object.values(sheet).map((marks) => marks.replace(/\.+$/, '').length))

export const marksIn = (sheet: Sheet, key: string) => (sheet[key] ?? '').padEnd(roundsIn(sheet) + 1, '.')

export const withMark = (sheet: Sheet, round: number, mark: Mark, keys: string[]): Sheet => ({
  ...sheet,
  ...Object.fromEntries(keys.map((key) => [key, [...marksIn(sheet, key)].with(round, mark).join('')])),
})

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
      of: (key) => marksIn(sheet, key),
      rounds: roundsIn(sheet),
      set: (round, mark, ...keys) => save(withMark(sheet, round, mark, keys)),
      clear: () => save({}),
      any: Object.values(sheet).some((r) => /[01]/.test(r)),
    }),
    [sheet, save],
  )
}
