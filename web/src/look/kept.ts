import { useCallback, useState } from 'react'
import type { Answers } from './count'

/** What somebody has counted so far. It stays on their computer, because nobody counts eighty orders in one go. */
export interface Kept {
  /** The agents of those who had somebody in their seat. */
  seated: string[]
  answers: Answers
}

const keyOf = (deck: string) => `dejavu/look/${deck}`

export function useKept(deck: string, agents: string[]): [Kept, (kept: Kept) => void] {
  const [kept, setKept] = useState<Kept>(() => {
    const fresh = { seated: agents, answers: {} }
    // Private windows may refuse to store anything, and then every visit starts anew.
    try {
      return { ...fresh, ...(JSON.parse(localStorage.getItem(keyOf(deck)) ?? '{}') as Partial<Kept>) }
    } catch {
      return fresh
    }
  })
  const keep = useCallback(
    (next: Kept) => {
      setKept(next)
      try {
        localStorage.setItem(keyOf(deck), JSON.stringify(next))
      } catch {
        // See above.
      }
    },
    [deck],
  )
  return [kept, keep]
}
