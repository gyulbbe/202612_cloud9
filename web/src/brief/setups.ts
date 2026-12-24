import type { Brief, Choice, MapBrief, Price } from '../data/types'
import { after, type LiveForecast } from '../engine'

/** Where one of their sentinels sets up, and what it costs to run into it. */
export interface Setup {
  who: string
  agent: string
  choice: Choice
  /** Chance per site, in the order of the map's sites. */
  sites: LiveForecast[]
  price?: Price
}

export function setupsOf(brief: Brief, map: MapBrief, played: number): Setup[] {
  return map.defence.choices
    .filter((c) => c.family === 'setup-site' && plays(map, c))
    .map((choice) => ({
      who: brief.players.find((p) => p.id === choice.player)?.name ?? 'Unknown',
      agent: choice.agent!,
      choice,
      sites: choice.options.map((o, i) => after({ ...choice, p: o.p, league: o.league }, choice.actual?.slice(0, played) ?? '', String(i))),
      price: map.prices.find((p) => p.agent === choice.agent),
    }))
}

/** Either they played the agent in this match, or it is what we expect them to pick. */
const plays = (map: MapBrief, c: Choice) =>
  c.actual !== undefined ||
  (map.lineup.every((l) => l.actual === undefined) && (map.lineup.find((l) => l.player === c.player)?.options.find((o) => o.label === c.agent)?.p ?? 0) >= 0.3)

/** Win probability an early attack is expected to give up on every site. Undefined unless the price is proven. */
export function costsOf(setups: Setup[]): number[] | undefined {
  const priced = setups.filter((s) => s.price?.proven)
  if (!priced.length) return undefined
  return priced[0]!.sites.map((_, i) => priced.reduce((sum, s) => sum + s.sites[i]!.probability * s.price!.gain, 0))
}
