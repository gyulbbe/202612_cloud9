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

/** One seat of a rehearsal, on the phone of whoever sits in it. */
export interface SeatView {
  page: 'seat'
  deck: string
  agent: string
  /** Which of the rounds, from 1. Phones like to forget a page, and it goes on where it was. Missing for whoever has just come. */
  round?: number
  /** Another deck to go on with, after a round to warm up. */
  then?: string
  /** The voice starts by itself, for somebody who writes a round and wants to hear it. A new number starts it again. */
  now?: string
}

/** A round that a coach is writing. */
export interface WriteView {
  page: 'write'
  /** The round itself, or only a map and a side to begin with: "lotus.attack". Empty for an example. */
  deck: string
  /** Whose lines are open. */
  agent?: string
}

/** What an address asks for. A brief may leave everything open. The coach has a rehearsal on one page, and looks back at it on another. */
export type Asked = ({ page: 'brief' } & Partial<Omit<View, 'page'>>) | { page: 'solo' } | { page: 'proof' } | { page: 'rehearse' | 'look'; deck: string } | SeatView | WriteView

/** Chat programs like to cut links. A part that no longer makes sense is as good as none. */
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
  const q = new URLSearchParams(query)
  if (page === 'proof') return { page }
  if ((page === 'rehearse' || page === 'look') && match) return { page, deck: match }
  if (page === 'write') return { page, deck: match ?? '', agent: q.get('seat') ?? undefined }
  if (page === 'seat' && match) {
    const round = Math.floor(Number(q.get('round')))
    return { page, deck: match, agent: team ?? '', round: round >= 1 ? round : undefined, then: q.get('then') || undefined, now: q.get('now') ?? undefined }
  }
  if (page !== 'brief') return { page: 'solo' }
  if (!match) return { page }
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

export const deckHref = (page: 'rehearse' | 'look', deck: string) => `#/${page}/${encodeURIComponent(deck)}`
export const writeHref = (deck = '', agent?: string) => `#/write${deck && `/${encodeURIComponent(deck)}`}${agent ? `?seat=${encodeURIComponent(agent)}` : ''}`
export const seatHref = (deck: string, agent: string, more: { round?: number; then?: string; now?: string } = {}) => {
  const q = new URLSearchParams(Object.entries(more).map(([name, value]) => [name, String(value)]))
  return `#/seat/${encodeURIComponent(deck)}/${encodeURIComponent(agent)}${q.size ? `?${q}` : ''}`
}

export function href(v: View): string {
  const q = new URLSearchParams()
  if (v.mode === 'did') q.set('show', 'did')
  if (v.round) q.set('round', String(v.round))
  const tail = q.size ? `?${q}` : ''
  const path = [v.page, v.match, v.team, ...(v.map ? [v.map, ...(v.side ? [v.side] : [])] : [])]
  return `#/${path.map(encodeURIComponent).join('/')}${tail}`
}

const listeners = new Set<() => void>()
function subscribe(l: () => void) {
  listeners.add(l)
  window.addEventListener('hashchange', l)
  return () => {
    listeners.delete(l)
    window.removeEventListener('hashchange', l)
  }
}

/** The address changes, and nobody has to go back through every step. The browser does not tell anybody about it. */
export function replaceHash(hash: string) {
  history.replaceState(null, '', hash)
  listeners.forEach((l) => l())
}

export function useHash(): [Asked, (v: View, replace?: boolean) => void] {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  const go = useCallback((v: View, replace = false) => {
    if (replace) replaceHash(href(v))
    else window.location.hash = href(v)
  }, [])
  return [useMemo(() => parse(hash), [hash]), go]
}
