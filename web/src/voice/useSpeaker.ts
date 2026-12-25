import { useEffect, useMemo, useState } from 'react'
import type { Seat } from '../data/types'
import { useLanguage } from '../language/Languages'
import { Speaker, type Tongue } from './speaker'
import { placesOf, wordsOf } from './words'

/**
 * One voice for as long as the page is open.
 *
 * @param waits while nobody can see the page. In a game it goes on, because the round does not wait either.
 */
export function useSpeaker({ waits }: { waits: boolean }): Speaker {
  const [speaker] = useState(() => new Speaker())
  useEffect(() => {
    const look = () => waits && speaker.hold(document.hidden)
    document.addEventListener('visibilitychange', look)
    return () => {
      document.removeEventListener('visibilitychange', look)
      speaker.stop()
    }
  }, [speaker, waits])
  return speaker
}

/** The language on screen, for the orders of these seats. */
export function useTongue(seats: Seat[]): Tongue {
  const t = useLanguage()
  return useMemo(() => {
    const places = placesOf(seats)
    return { code: t.code, words: (phrase) => wordsOf(phrase, places, t) }
  }, [seats, t])
}
