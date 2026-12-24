import type { MatchRef } from '../data/types'
import { daysBetween } from '../data/words'
import { lostIn, type Habit } from './model'

/** A round on the VOD in which they did what we expect again, and lost. */
export interface Clip {
  match: MatchRef
  round: number
  habits: Habit[]
  /** Where the attack went, written like in Tape.attack. */
  end: string
  /** The second at which it got onto that site. */
  hit?: number
  /** For how long the round was played. */
  seconds: number
  /** Whom the player played for, when it was another team. */
  team?: string
}

/** As many as fit into what is left of an evening. */
const ENOUGH = 6

/**
 * The rounds to watch first, and how many there were to choose from. One after the other the round that adds most: a habit
 * counts by how likely it is, less in old film, just like in the forecast, and half, a third and so on once it has been
 * shown. Of two that add the same, the newer one.
 * @param day the day of the match, from which the age of film is counted
 */
export function watchList(habits: Habit[], film: MatchRef[], day: string): { clips: Clip[]; of: number } {
  const lost = lostWith(habits, film).toSorted(byDate)
  const rest = [...lost]
  const shown = new Map<Habit, number>()
  const adds = ({ habits, match }: Clip) =>
    habits.reduce((sum, h) => sum + (h.spot.p * 0.5 ** (daysBetween(match.date, day) / h.spot.fades)) / (1 + (shown.get(h) ?? 0)), 0)
  const list: Clip[] = []
  while (list.length < ENOUGH && rest.length) {
    const best = rest.reduce((a, b) => (adds(b) > adds(a) ? b : a))
    rest.splice(rest.indexOf(best), 1)
    for (const h of best.habits) shown.set(h, (shown.get(h) ?? 0) + 1)
    list.push(best)
  }
  return { clips: list.toSorted(byDate), of: lost.length }
}

/** Every round on film that they lost with at least one of these habits on the map. */
function lostWith(habits: Habit[], film: MatchRef[]): Clip[] {
  const clips = new Map<string, Clip>()
  for (const habit of habits) {
    for (const { match, rounds, from, attack, hit, seconds, team } of habit.spot.tape) {
      if (from === undefined || !attack) continue
      for (const [i, seen] of [...rounds].entries()) {
        if (seen !== '1' || !lostIn(habit.spot.family, attack[i]!)) continue
        const round = from + i
        const clip = clips.get(`${match}/${round}`) ?? { match: film[match]!, round, habits: [], end: attack[i]!, hit: hit?.[i] ?? undefined, seconds: seconds?.[i] ?? 0, team }
        clip.habits.push(habit)
        clips.set(`${match}/${round}`, clip)
      }
    }
  }
  return [...clips.values()]
}

/** Newest match first, and inside a match from the first round on. */
const byDate = (a: Clip, b: Clip) => b.match.date.localeCompare(a.match.date) || a.match.id.localeCompare(b.match.id) || a.round - b.round
