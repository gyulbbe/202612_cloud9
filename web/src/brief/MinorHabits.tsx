import { percent } from '../data/words'
import type { LiveForecast } from '../engine'
import { whereOf, type Habit } from './model'

/** Plants, look-alikes and what everybody does: worth a line each. */
export function MinorHabits({ habits, forecasts, onActive }: { habits: Habit[]; forecasts: Map<string, LiveForecast>; onActive: (...keys: string[]) => void }) {
  const plants = habits.filter((h) => h.kind === 'plant')
  const traps = habits.filter((h) => h.kind === 'trap')
  const standard = habits.filter((h) => h.kind === 'standard')
  const line = (h: Habit, note: string) => (
    <li key={h.key} onPointerEnter={() => onActive(h.key)} onPointerLeave={() => onActive()} className="flex justify-between gap-4 py-1">
      <span>
        <b className="font-bold">{h.who}</b> {h.what} {whereOf(h)}
      </span>
      <span className="text-right whitespace-nowrap">{note}</span>
    </li>
  )
  return (
    <div className="mt-6 space-y-5 text-sm">
      {plants.length > 0 && (
        <section className="break-inside-avoid">
          <h2 className="text-xl font-extrabold">Where the spike goes down</h2>
          <p className="text-ink-2">When they plant on that site, how often it is at the mark on the map.</p>
          <ul className="mt-1.5">{plants.slice(0, 5).map((h) => line(h, `${forecasts.get(h.key)!.percent}%`))}</ul>
        </section>
      )}
      {traps.length > 0 && (
        <section className="break-inside-avoid">
          <h2 className="text-xl font-extrabold">Looks like a habit, isn’t</h2>
          <ul className="mt-1.5">{traps.slice(0, 4).map((h) => line(h, `film ${percent(h.spot.film)}, expect ${forecasts.get(h.key)!.percent}%`))}</ul>
        </section>
      )}
      {standard.length > 0 && (
        // Paper cannot be unfolded.
        <details className="print:hidden">
          <summary className="cursor-pointer font-semibold">
            {standard.length} {habits.some((h) => h.kind === 'own') ? 'more' : standard.length === 1 ? 'thing' : 'things'} that every team does here
          </summary>
          <ul className="mt-1.5">{standard.map((h) => line(h, `${forecasts.get(h.key)!.percent}%, league ${percent(h.spot.league)}`))}</ul>
        </details>
      )}
    </div>
  )
}
