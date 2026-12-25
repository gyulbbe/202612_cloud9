import type { Order, Practice, Rehearsal } from '../data/types'
import { sizeOf } from '../rehearse/deck'
import { RULES } from '../rehearsal'

/** One order to use something, for somebody who looks for it in the replay. */
export interface Asked {
  /** Under this name the answer is kept. */
  id: string
  round: number
  agent: string
  player: string
  order: Order
  /** Between these seconds of the round. Missing for what had to be there before it. */
  between?: [number, number]
}

/** Everything that somebody was told to use, in the order in which it comes in the replay. Only seats in which somebody sat. */
export function askedOf(deck: Rehearsal, seated: string[]): Asked[] {
  return deck.rounds.flatMap((r, round) =>
    r.seats
      .filter((s) => seated.includes(s.agent))
      .flatMap(({ agent, player, setUp, orders }) =>
        [...setUp, ...orders.filter((o) => o.what)].map((order, i): Asked => ({
          id: `${round + 1}/${agent}/${i + 1}`,
          round,
          agent,
          player,
          order,
          between: order.at === undefined ? undefined : [Math.max(0, order.at - RULES.seconds), order.at + RULES.seconds],
        })),
      )
      .toSorted((a, b) => (a.order.at ?? -1) - (b.order.at ?? -1)),
  )
}

/** What somebody has found in the replay: 1 for done. */
export type Answers = Record<string, 0 | 1>

export interface Count {
  done: number
  judged: number
  of: number
  /** For each seat and for each round: done, and of how many that have been judged. */
  seats: Map<string, [number, number]>
  rounds: [number, number][]
}

export function countOf(asked: Asked[], answers: Answers): Count {
  const count: Count = { done: 0, judged: 0, of: asked.length, seats: new Map(), rounds: [] }
  for (const { id, agent, round } of asked) {
    const answer = answers[id]
    const seat = count.seats.get(agent) ?? [0, 0]
    const its = (count.rounds[round] ??= [0, 0])
    count.seats.set(agent, seat)
    if (answer === undefined) continue
    count.judged++
    count.done += answer
    for (const c of [seat, its]) {
      c[0] += answer
      c[1]++
    }
  }
  return count
}

/** How much of a match such a rehearsal had shown in the study, by the share of orders that were done. Only up to five and from two seats, and not below the lowest share that was counted. */
export function metBy(practice: Practice, rounds: number, partners: number, done: number): number | undefined {
  const row = sizeOf(practice, rounds)?.standIns.find((s) => s.partners === partners)
  // Rounded down, so that nobody reads more into it than was counted.
  const step = practice.done.findLastIndex((d) => d <= done + 1e-9)
  return row?.met[step]
}
