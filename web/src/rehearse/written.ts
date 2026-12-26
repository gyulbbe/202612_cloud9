import { CutOff, useData } from '../data/load'
import type { MapSheet, Order, Rehearsal, Seat, Side } from '../data/types'
import { groundOf, written, type WrittenOrder } from '../rehearsal'

/** A round that somebody wrote by hand is not in a file. All of it is in the address, behind this sign. */
export const MARK = '~'

export interface WrittenRound extends Rehearsal {
  /** Missing for the rounds that come from film. */
  flaws?: { agent: string; line: number; kind: string; name?: string; meters?: number; seconds?: number }[]
  /** An address with one seat is short enough for a code. */
  only?: (agent: string) => string
}

/** The one name that does not fit into an address. */
export const agentOf = (word: string) => (word === 'kay-o' ? 'kay/o' : word)

const orderOf = ({ at, what, place, x, y, way }: WrittenOrder, timed = true): Order => ({ at: timed ? (at ?? undefined) : undefined, what: what ?? undefined, place, x, y, way: way ?? undefined })

function read(text: string, maps: MapSheet[]): WrittenRound {
  const round = written(text)
  const sheet = maps.find((m) => m.id === round?.map)
  if (!round || !sheet) throw new CutOff()
  const { callouts } = sheet
  const all = round.seats(groundOf(sheet), callouts.map((c) => c.label), callouts.map((c) => c.x), callouts.map((c) => c.y))
  const seats = all.flatMap(({ agent, start, setUp, before, orders }): Seat[] =>
    start ? [{ agent: agentOf(agent), player: '', start: { label: start.place, x: start.x, y: start.y }, setUp: setUp.map((o) => orderOf(o, false)), before, orders: orders.map((o) => orderOf(o)), leftOut: 0 }] : [],
  )
  return {
    team: '',
    name: '',
    map: round.map,
    side: round.side as Side,
    agents: seats.map((s) => s.agent),
    habits: [],
    film: [],
    from: 0,
    rounds: [{ match: 0, number: 1, won: false, habits: [], seats }],
    flaws: all.flatMap(({ agent, flaws }) => flaws.map(({ line, kind, name, meters, seconds }) => ({ agent: agentOf(agent), line, kind, name: name ?? undefined, meters: meters ?? undefined, seconds: seconds ?? undefined }))),
    only: (agent) => MARK + round.only(agent),
  }
}

/** The part of [agent] in a round that somebody wrote, as the name of a deck. Missing when nobody plays them there. */
export function partIn(text: string | undefined, agent: string): string | undefined {
  const part = text && written(text)?.only(agent)
  return part && written(part) ? MARK + part : undefined
}

const cache = new Map<string, WrittenRound>()

/** The rounds that an address stands for: from a file that the pipeline has written, or from somebody's own hand. */
export function useDeck(name: string, maps: MapSheet[]): WrittenRound {
  if (!name.startsWith(MARK)) return useData<Rehearsal>(`rehearsal/${name}.json`)
  let hit = cache.get(name)
  if (!hit) cache.set(name, (hit = read(name.slice(MARK.length), maps)))
  return hit
}
