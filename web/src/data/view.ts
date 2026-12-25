import { useCallback, useMemo, useSyncExternalStore } from 'react'
import type { Side } from './types'

/** A brief. Everything that decides what is on screen lives in the address bar, so a coach can send a link to a moment. */
export interface View {
  page: 'brief'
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

/** What an address asks for. A brief may leave everything open. */
export type Asked = ({ page: 'brief' } & Partial<Omit<View, 'page'>>) | { page: 'solo' } | { page: 'proof' }

const listeners = new Set<() => void>()
window.addEventListener('hashchange', () => listeners.forEach((l) => l()))

/** Chat programs like to cut links. A part that makes no sense any more is as good as none. */
function decoded(part: string): string {
  try {
    return decodeURIComponent(part)
  } catch {
    return ''
  }
}

export function parse(hash: string): Asked {
  const [path = '', query = ''] = hash.replace(/^#\/?/, '').split('?')
  const [page, match, team, map, side] = path.split('/').map(decoded)
  if (page === 'proof') return { page }
  if (page !== 'brief') return { page: 'solo' }
  if (!match) return { page }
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
  const q = new URLSearchParams()
  if (v.mode === 'did') q.set('show', 'did')
  if (v.round) q.set('round', String(v.round))
  const tail = q.size ? `?${q}` : ''
  const path = [v.page, v.match, v.team, ...(v.map ? [v.map, ...(v.side ? [v.side] : [])] : [])]
  return `#/${path.map(encodeURIComponent).join('/')}${tail}`
}

export function useHash(): [Asked, (v: View, replace?: boolean) => void] {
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
  return [useMemo(() => parse(hash), [hash]), go]
}
