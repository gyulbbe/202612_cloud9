import type { Brief, MapBrief, Price } from '../data/types'
import { after, type LiveForecast } from '../engine'

/** Where one of their sentinels sets up, and what it costs to run into it. */
export interface Setup {
  who: string
  agent: string
  /** Chance that they bring the agent: 1 once the match is on. */
  pick: number
  /** Chance per site, in the order of the map's sites, if they do. */
  sites: LiveForecast[]
  price?: Price
}

/** Worth planning around: proven in the league, and clear of zero on this map. */
export const holds = (price: Price) => price.proven && price.high < 0

export function setupsOf(brief: Brief, map: MapBrief, played: number): Setup[] {
  return map.defense.choices
    .filter((c) => c.family === 'setup-site')
    // From the first round on everybody can see who plays what. The evening before, nobody can.
    .filter((c) => !played || c.actual !== undefined)
    .map((choice) => ({
      who: brief.players.find((p) => p.id === choice.player)?.name ?? 'Unknown',
      agent: choice.agent!,
      pick: played ? 1 : (choice.pick ?? 1),
      sites: choice.options.map((o, i) => after({ ...choice, p: o.p, league: o.league }, choice.actual?.slice(0, played) ?? '', [], String(i))),
      price: map.prices.find((p) => p.subject === choice.agent),
    }))
}

/** Anything less, and nobody would plan around it. */
export const isWorthSaying = (cost: number) => cost <= -0.03

/** The site where an early attack is expected to give up most, and how much. */
export function worstOf(costs: number[]): { site: number; cost: number } | undefined {
  const cost = Math.min(...costs)
  return isWorthSaying(cost) ? { site: costs.indexOf(cost), cost } : undefined
}

/**
 * Win probability an early attack is expected to give up on every site. Undefined unless the price holds.
 * Like every mark on the map this assumes that they bring the agent. If two players might, the likelier one counts more.
 */
export function costsOf(setups: Setup[]): number[] | undefined {
  const priced = setups.filter((s) => s.price && holds(s.price))
  if (!priced.length) return undefined
  const picks = priced.reduce((sum, s) => sum + s.pick, 0)
  return priced[0]!.sites.map((_, i) => priced.reduce((sum, s) => sum + (s.pick / picks) * s.sites[i]!.probability * s.price!.gain, 0))
}
