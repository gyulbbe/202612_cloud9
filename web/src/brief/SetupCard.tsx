import type { RefObject } from 'react'
import type { MapSheet, Price, Trial } from '../data/types'
import { percent } from '../data/words'
import { useLanguage } from '../language/Languages'
import { SAFE_PICK } from './model'
import { costsOf, holds, worstOf, type Setup } from './setups'

/** The one thing about running into a setup that could be proven, in one line for the top of the brief. */
export function WorstEarly({ setups, sheet, onWhy }: { setups: Setup[]; sheet: MapSheet; onWhy: () => void }) {
  const t = useLanguage().setups
  const worst = worstOf(costsOf(setups) ?? [])
  if (!worst) return null
  const unsure = setups.filter((s) => s.price && holds(s.price) && s.pick < SAFE_PICK)
  return (
    <p className="mt-1.5 text-[15px]">
      {t.worst(<b className="font-extrabold">{sheet.sites[worst.site]!.label}</b>, worst.cost, unsure)}{' '}
      <button type="button" onClick={onWhy} className="font-semibold underline print:hidden">
        {t.why}
      </button>
    </p>
  )
}

/** Which site their sentinel locks down, and what running into it costs. */
export function SetupCard({ setups, sheet, trial, at }: { setups: Setup[]; sheet: MapSheet; trial: Trial; at: RefObject<HTMLElement | null> }) {
  const t = useLanguage()
  if (!setups.length) return null
  const warns = worstOf(costsOf(setups) ?? []) !== undefined
  return (
    <section ref={at} className="mt-7 scroll-mt-5 break-inside-avoid">
      <h2 className="text-xl font-extrabold">{setups.some((s) => s.price && holds(s.price)) ? t.setups.avoid : t.setups.title}</h2>
      {setups.map((s) => (
        <div key={s.who + s.agent} className="mt-3">
          <p className="text-[15px]">
            <b className="font-bold">{s.who}</b> {s.pick < SAFE_PICK ? t.setups.onIf(s.agent, s.pick) : t.setups.on(s.agent)}
          </p>
          <ul className="mt-1.5 grid auto-cols-fr grid-flow-col gap-2">
            {s.sites.map((f, i) => (
              <li key={sheet.sites[i]!.label} className="bg-sky-soft rounded-xl px-3 py-2">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-lg font-black font-stretch-expanded">{sheet.sites[i]!.label}</span>
                  <span className="text-lg font-bold">{percent(f.probability)}</span>
                </span>
                <span className="bg-cloud mt-1.5 block h-1.5 overflow-hidden rounded-full">
                  <span className="bg-league block h-full rounded-full transition-[width] duration-500" style={{ width: percent(f.probability) }} />
                </span>
                {s.price && holds(s.price) && <span className="mt-1.5 block text-[13px]">{t.setups.early(f.probability * s.price.gain)}</span>}
              </li>
            ))}
          </ul>
          <Split setup={s} />
          {s.price && (
            <p className="text-ink-2 mt-2 text-sm">
              <Cost price={s.price} into={t.cost.all(s.agent)} /> {holds(s.price) && <Sum setup={s} sheet={sheet} gain={s.price.gain} />}
            </p>
          )}
        </div>
      ))}
      {warns && (
        <p className="text-ink-2 mt-2 text-sm">
          {t.setups.trial(trial.gain)} {trial.high >= 0 && t.setups.trialUnproven(trial.rounds)}
        </p>
      )}
    </section>
  )
}

/** What the sites leave over. */
function Split({ setup }: { setup: Setup }) {
  const t = useLanguage().setups
  const rest = 1 - setup.sites.reduce((sum, f) => sum + f.probability, 0)
  return (
    <p className="text-ink-2 mt-1.5 text-[13px]">
      {t.most} {rest >= 0.05 && t.split(rest)}
    </p>
  )
}

/** How a price and a chance make the number on a site, shown for the likeliest one. */
function Sum({ setup, sheet, gain }: { setup: Setup; sheet: MapSheet; gain: number }) {
  const t = useLanguage().setups
  const chances = setup.sites.map((f) => f.probability)
  const top = chances.indexOf(Math.max(...chances))
  return t.sum(chances[top]!, gain, sheet.sites[top]!.label)
}

/** What the league's rounds say about attacking a site early while [into] is set up on it. No advice where there is no proof. */
export function Cost({ price, into }: { price: Price; into: string }) {
  const { holds: proven, elsewhere, luck, unproven } = useLanguage().cost
  const { gain, low, high, rounds } = price
  const say = holds(price) ? proven : price.proven ? elsewhere : low * high > 0 ? luck : unproven
  return say(into, gain, low, high, rounds)
}
