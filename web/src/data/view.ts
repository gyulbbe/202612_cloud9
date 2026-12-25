import { useCallback, useSyncExternalStore } from 'react'
import type { Side } from './types'

/** Everything that decides what is on screen lives in the address bar, so a coach can send a link to a moment. */
export interface View {
  page: 'brief' | 'proof'
  /** A match that has been played, or "next" for the one that has not. */
  match: string
  team: string
  /** Without a map or a side, the brief opens where there is most to say. */
  map?: string
  side?: Side
  mode: 'did' | 'again'
  /** The number of the round as on the VOD. 0 is the evening before. */
  round: number
}

const listeners = new Set<() => void>()
window.addEventListener('hashchange', () => listeners.forEach((l) => l()))

/** Half a link, as chat programs like to cut them, is as good as none. */
function partsOf(path: string): string[] {
  try {
    return path.split('/').map(decodeURIComponent)
  } catch {
    return []
  }
}

export function parse(hash: string): Partial<View> {
  const [path = '', query = ''] = hash.replace(/^#\/?/, '').split('?')
  const [page, match, team, map, side] = partsOf(path)
  if (page === 'proof') return { page }
  if (page !== 'brief') return {}
  const q = new URLSearchParams(query)
  return {
    page,
    match,
    team,
    map: map || undefined,
    side: side === 'attack' || side === 'defense' ? side : undefined,
    mode: q.get('show') === 'did' ? 'did' : 'again',
    round: Number(q.get('round') ?? 0),
  }
}

export function href(v: View): string {
  if (v.page === 'proof') return '#/proof'
  const q = new URLSearchParams()
  if (v.mode === 'did') q.set('show', 'did')
  if (v.round) q.set('round', String(v.round))
  const tail = q.size ? `?${q}` : ''
  const path = [v.page, v.match, v.team, ...(v.map ? [v.map, ...(v.side ? [v.side] : [])] : [])]
  return `#/${path.map(encodeURIComponent).join('/')}${tail}`
}

export function useHash(): [Partial<View>, (v: View, replace?: boolean) => void] {
  const hash = useSyncExternalStore(
    (l) => {
      listeners.add(l)
      return () => listeners.delete(l)
    },
    () => window.location.hash,
  )
  const go = useCallback((v: View, replace = false) => {
    if (replace) {
      history.replaceState(null, '', href(v))
      listeners.forEach((l) => l())
    } else window.location.hash = href(v)
  }, [])
  return [parse(hash), go]
}
