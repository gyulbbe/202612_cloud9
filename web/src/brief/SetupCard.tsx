import type { MapSheet } from '../data/types'
import { agentName, percent, points } from '../data/words'
import type { Setup } from './setups'

/** Which site their sentinel locks down, and whether that should change our plan. */
export function SetupCard({ setups, sheet }: { setups: Setup[]; sheet: MapSheet }) {
  if (!setups.length) return null
  return (
    <section className="mt-7">
      <h2 className="text-xl font-extrabold">{setups.some((s) => s.price?.proven) ? 'Where not to run early' : 'Where they set up'}</h2>
      {setups.map((s) => (
        <div key={s.who + s.agent} className="mt-3">
          <p className="text-[15px]">
            <b className="font-bold">{s.who}</b> sets up {agentName(s.agent)} on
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
                {s.price?.proven && <span className="mt-1.5 block text-[13px]">{points(f.probability * s.price.gain)} pts if hit early</span>}
              </li>
            ))}
          </ul>
          {s.price && <PriceLine setup={s} />}
        </div>
      ))}
    </section>
  )
}

function PriceLine({ setup }: { setup: Setup }) {
  const { price, agent } = setup
  if (!price) return null
  const name = agentName(agent)
  return price.proven ? (
    <p className="text-ink-2 mt-2 text-sm">
      Attacks that reach a site before 0:35 win {Math.abs(price.gain * 100).toFixed(0)} points less often when {name} is set up on it. Measured on{' '}
      {price.rounds.toLocaleString('en')} league rounds before this match; it held in both halves of them.
    </p>
  ) : (
    <p className="text-ink-2 mt-2 text-sm">
      We could not prove that running into {name} early costs anything. The best guess is {points(price.gain)} points, but it did not hold up across the season. Attack
      where you want.
    </p>
  )
}
