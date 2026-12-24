import type { RefObject } from 'react'
import type { MapSheet, Price, Trial } from '../data/types'
import { agentName, percent, points } from '../data/words'
import { SAFE_PICK } from './model'
import { costsOf, holds, worstOf, type Setup } from './setups'

const or = new Intl.ListFormat('en', { type: 'disjunction' })

/** The one thing about running into a setup that could be proven, in one line for the top of the brief. */
export function WorstEarly({ setups, sheet, onWhy }: { setups: Setup[]; sheet: MapSheet; onWhy: () => void }) {
  const worst = worstOf(costsOf(setups) ?? [])
  if (!worst) return null
  const unsure = setups.filter((s) => s.price && holds(s.price) && s.pick < SAFE_PICK)
  return (
    <p className="mt-1.5 text-[15px]">
      Worst site to hit in the first 35 seconds: <b className="font-extrabold">{sheet.sites[worst.site]!.label}</b>, {points(worst.cost)} points of win chance
      {unsure.length > 0 && ` if ${or.format(unsure.map((s) => `${s.who} picks ${agentName(s.agent)}`))}`}.{' '}
      <button type="button" onClick={onWhy} className="font-semibold underline print:hidden">
        Why
      </button>
    </p>
  )
}

/** Which site their sentinel locks down, and what running into it costs. */
export function SetupCard({ setups, sheet, trial, at }: { setups: Setup[]; sheet: MapSheet; trial: Trial; at: RefObject<HTMLElement | null> }) {
  if (!setups.length) return null
  const warns = worstOf(costsOf(setups) ?? []) !== undefined
  return (
    <section ref={at} className="mt-7 scroll-mt-5 break-inside-avoid">
      <h2 className="text-xl font-extrabold">{setups.some((s) => s.price && holds(s.price)) ? 'Where not to run early' : 'Where they set up'}</h2>
      {setups.map((s) => (
        <div key={s.who + s.agent} className="mt-3">
          <p className="text-[15px]">
            <b className="font-bold">{s.who}</b> {s.pick < SAFE_PICK ? `picks ${agentName(s.agent)} ${percent(s.pick)} of the time and then sets up on` : `sets up ${agentName(s.agent)} on`}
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
                {s.price && holds(s.price) && <span className="mt-1.5 block text-[13px]">{points(f.probability * s.price.gain)} pts if hit early</span>}
              </li>
            ))}
          </ul>
          <Split setup={s} />
          {s.price && (
            <p className="text-ink-2 mt-2 text-sm">
              <Cost price={s.price} into={agentName(s.agent)} /> {holds(s.price) && <Sum setup={s} sheet={sheet} gain={s.price.gain} />}
            </p>
          )}
        </div>
      ))}
      {warns && (
        <p className="text-ink-2 mt-2 text-sm">
          Where earlier briefs gave the setup even odds or better, early attacks won {Math.abs(trial.gain * 100).toFixed(0)} percentage points less often than on the same site
          otherwise.{trial.high >= 0 && ` That is from ${trial.rounds.toLocaleString('en')} rounds, too few to prove it, so take the warning as a hint.`}
        </p>
      )}
    </section>
  )
}

/** What the sites leave over. */
function Split({ setup }: { setup: Setup }) {
  const rest = 1 - setup.sites.reduce((sum, f) => sum + f.probability, 0)
  return (
    <p className="text-ink-2 mt-1.5 text-[13px]">
      Where most of their kit goes.{rest >= 0.05 && ` In the other ${percent(rest)} of rounds it is split between sites.`}
    </p>
  )
}

/** How a price and a chance make the number on a site, shown for the likeliest one. */
function Sum({ setup, sheet, gain }: { setup: Setup; sheet: MapSheet; gain: number }) {
  const chances = setup.sites.map((f) => f.probability)
  const top = chances.indexOf(Math.max(...chances))
  return (
    <>
      The number on a site is that price times the chance: {percent(chances[top]!)} of {Math.abs(gain * 100).toFixed(0)} is about {Math.abs(chances[top]! * gain * 100).toFixed(0)} on{' '}
      {sheet.sites[top]!.label}.
    </>
  )
}

/** What the league's rounds say about attacking a site early while [into] is set up on it. No advice where there is no proof. */
export function Cost({ price, into }: { price: Price; into: string }) {
  const rounds = `${price.rounds.toLocaleString('en')} league rounds before this match`
  const range = `${points(price.low)} to ${points(price.high)}`
  const less = `${Math.abs(price.gain * 100).toFixed(0)} percentage points ${price.gain < 0 ? 'less' : 'more'} often`
  if (holds(price)) {
    return (
      <>
        Attacks that reach a site in the first 35 seconds win {less} with {into} set up on it (95% range {range}). That is our estimate for this map, from {rounds}. League-wide it held in both
        halves of them.
      </>
    )
  }
  if (price.proven) {
    return (
      <>
        League-wide, attacks that run into {into} in the first 35 seconds win less often. How much less on this map we cannot say: {points(price.gain)} points, but {range} all fit the {rounds}.
      </>
    )
  }
  if (price.low * price.high > 0) {
    return (
      <>
        Attacks that ran into {into} in the first 35 seconds won {less} (95% range {range}, {rounds}). With this many questions asked at once that can still be luck, so do not count on it.
      </>
    )
  }
  return (
    <>
      We could not prove that running into {into} early costs anything: {points(price.gain)} points, but {range} all fit the {rounds}.
    </>
  )
}
