import { use } from 'react'
import type { Brief, Fixture } from './types'
import type { View } from './view'

const cache = new Map<string, Promise<unknown>>()

export class NotLoaded extends Error {
  constructor(
    readonly file: string,
    /** Missing if there was no answer, or one that nobody can read. */
    readonly status?: number,
  ) {
    super(`Could not load ${file}`)
  }
}

/** The address of the page has been cut off, so nobody can say what it was about. */
export class CutOff extends Error {}

/** Loads a data file once and keeps it. */
export function load<T>(path: string): Promise<T> {
  let hit = cache.get(path)
  if (!hit) {
    hit = fetch(`${import.meta.env.BASE_URL}data/${path}`)
      .then((r) => {
        if (!r.ok) throw new NotLoaded(path, r.status)
        return r.json()
      })
      // A browser explains a lost connection in its own words and in its own language.
      .catch((e: unknown) => {
        throw e instanceof NotLoaded ? e : new NotLoaded(path)
      })
    cache.set(path, hit)
  }
  return hit as Promise<T>
}

/** Suspends the component until the file is there. */
export function useData<T>(path: string): T {
  return use(load<T>(path))
}

/** The brief that an address stands for, and the match it was for if that has been played. */
export function useBrief({ match, team }: View): { fixture?: Fixture; brief: Brief } {
  if (match === 'next') return { brief: use(load<Brief>(`upcoming/${team}.json`)) }
  const fixture = use(load<Fixture>(`fixture/${match}.json`))
  return { fixture, brief: fixture.briefs.find((b) => b.team === team)! }
}
