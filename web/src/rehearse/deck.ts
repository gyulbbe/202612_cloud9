import type { Practice, Rehearsal } from '../data/types'
import { href } from '../data/view'
import { RULES, standInFor } from '../rehearsal'

/** Where a coach reads why these rounds were picked. */
export const briefOf = ({ match, team, map, side }: Rehearsal) => href({ page: 'brief', match: match?.id ?? 'next', team, map, side, mode: 'again', round: 0 })

/** The name of a rehearsal, as the pipeline gives it. */
export const nameOf = ({ match, team, map, side }: Rehearsal) => [match?.id ?? 'next', team, map, side].join('-')

/** So many rounds the pipeline picks for a rehearsal. */
export const DEALT = 6
/** Seconds from one buy phase to the next, when most of a round is played and the clock is paused until everybody is ready. */
const ROUND = 130
export const minutesOf = (rounds: number) => Math.round((rounds * ROUND) / 60)

/** Seconds, in steps of five, that the slowest of all seats needs before a round. Nothing when a buy phase is long enough. */
export function longestSetUp({ rounds }: Rehearsal): number | undefined {
  const longest = Math.max(...rounds.flatMap((r) => r.seats.map((seat) => standInFor(seat).settled())))
  return longest > RULES.buyPhase ? Math.ceil(longest / 5) * 5 : undefined
}

/** What was counted for as many rounds as this rehearsal has. */
export const sizeOf = (practice: Practice, rounds: number) => practice.sizes.find((s) => s.rounds === rounds)

/** The share of orders from which on so many stand-ins show more than the best scrim against a similar team. Nothing when they never do. */
export const passFor = (practice: Practice, rounds: number, partners: number): number | undefined => sizeOf(practice, rounds)?.standIns.find((s) => s.partners === partners)?.pass
