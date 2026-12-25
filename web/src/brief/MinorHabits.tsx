import { percent } from '../data/words'
import type { LiveForecast } from '../engine'
import { useLanguage } from '../language/Languages'
import type { Habit } from './model'

/** Plants, look-alikes and what everybody does: worth a line each. */
export function MinorHabits({ habits, forecasts, onActive }: { habits: Habit[]; forecasts: Map<string, LiveForecast>; onActive: (...keys: string[]) => void }) {
  const t = useLanguage()
  const plants = habits.filter((h) => h.kind === 'plant')
  const traps = habits.filter((h) => h.kind === 'trap')
  const standard = habits.filter((h) => h.kind === 'standard')
  const chance = (h: Habit) => forecasts.get(h.key)!.percent / 100
  const line = (h: Habit, note: string) => (
    <li key={h.key} onPointerEnter={() => onActive(h.key)} onPointerLeave={() => onActive()} className="flex justify-between gap-4 py-1">
      <span>
        <b className="font-bold">{h.who}</b> {t.habit.full(h.spot)}
      </span>
      <span className="text-right whitespace-nowrap">{note}</span>
    </li>
  )
  return (
    <div className="mt-6 space-y-5 text-sm">
      {plants.length > 0 && (
        <section className="break-inside-avoid">
          <h2 className="text-xl font-extrabold">{t.minor.plants}</h2>
          <p className="text-ink-2">{t.minor.plantsWhy}</p>
          <ul className="mt-1.5">{plants.slice(0, 5).map((h) => line(h, percent(chance(h))))}</ul>
        </section>
      )}
      {traps.length > 0 && (
        <section className="break-inside-avoid">
          <h2 className="text-xl font-extrabold">{t.minor.traps}</h2>
          <ul className="mt-1.5">{traps.slice(0, 4).map((h) => line(h, t.minor.trap(h.spot.film, chance(h))))}</ul>
        </section>
      )}
      {standard.length > 0 && (
        // Paper cannot be unfolded.
        <details className="print:hidden">
          <summary className="cursor-pointer font-semibold">
            {t.minor.standard(
              standard.length,
              habits.some((h) => h.kind === 'own'),
            )}
          </summary>
          <ul className="mt-1.5">{standard.map((h) => line(h, t.minor.league(chance(h), h.spot.league)))}</ul>
        </details>
      )}
    </div>
  )
}
