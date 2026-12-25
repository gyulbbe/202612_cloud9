import type { Order, Seat } from '../data/types'
import type { Language } from '../language/en'
import { slug, type Phrase } from '../rehearsal'

/** The places in some seats, by the names that the recordings have for them. */
export function placesOf(seats: Seat[]): Map<string, string> {
  const all = seats.flatMap((s) => [s.start.label, ...[...s.setUp, ...s.orders].flatMap((o) => (o.towards ? [o.place, o.towards] : [o.place]))])
  return new Map(all.map((label) => [slug(label), label]))
}

/** What a phrase says, in the language on screen: "walk/c-garage" is "Go to C Garage". */
export function wordsOf(phrase: string, places: Map<string, string>, t: Language): string {
  const [kind, what = ''] = phrase.split('/')
  const place = () => t.place(places.get(what) ?? what)
  switch (kind) {
    case 'walk':
      return t.order.walk(place())
    case 'towards':
      return t.order.towards(place())
    case 'from':
      return t.order.from(place())
    case 'wait':
      return t.order.wait(place())
    case 'use':
      return t.order.use(what)
    case 'count':
      return t.order.count[what as keyof typeof t.order.count]
    default:
      return t.order[what === 'when-it-starts' ? 'start' : 'free']
  }
}

/** An order in letters that fill the screen: where to go, what to use, and in the last seconds only the countdown. */
export function bigWords(order: Order, left: number, t: Language): string {
  if (!order.what) return order.towards ? t.order.towards(t.place(order.towards)) : t.order.walk(t.place(order.place))
  if (left > 3) return t.order.use(order.what)
  return left > 0 ? String(left) : t.order.count.now
}

/** A part of a track, moved to its beginning. */
export function cut(phrases: Phrase[], from: number, to = phrases.length): Phrase[] {
  const some = phrases.slice(from, to)
  const start = some[0]?.from ?? 0
  return some.map(({ name, from, seconds }) => ({ name, from: from - start, seconds }) as Phrase)
}
