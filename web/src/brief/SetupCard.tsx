import type { MapSheet, Price } from '../data/types'
import { agentName, percent, points } from '../data/words'
import type { Setup } from './setups'

/** Which site their sentinel locks down, and what running into it costs. */
export function SetupCard({ setups, sheet }: { setups: Setup[]; sheet: MapSheet }) {
  if (!setups.length) return null
  return (
    <section className="mt-7">
      <h2 className="text-xl font-extrabold">{setups.some((s) => s.price?.proven) ? 'Where not to run early' : 'Where they set up'}</h2>
      {setups.map((s) => (
        <div key={s.who + s.agent} className="mt-3">
          <p className="text-[15px]">
            <b className="font-bold">{s.who}</b> {s.pick < 0.9 ? `picks ${agentName(s.agent)} ${percent(s.pick)} of the time and then sets up on` : `sets up ${agentName(s.agent)} on`}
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
          {s.price && (
            <p className="text-ink-2 mt-2 text-sm">
              <Cost price={s.price} into={agentName(s.agent)} />
            </p>
          )}
        </div>
      ))}
    </section>
  )
}

/** What the league's rounds say about attacking a site early while [into] is set up on it. No advice where there is no proof. */
export function Cost({ price, into }: { price: Price; into: string }) {
  const rounds = `${price.rounds.toLocaleString('en')} league rounds before this match`
  const range = `${points(price.low)} to ${points(price.high)}`
  return price.proven ? (
    <>
      Attacks that reach a site before 0:35 win {Math.abs(price.gain * 100).toFixed(0)} points less often with {into} set up on it (95% range {range}). Measured on {rounds}, and it held in
      both halves of them.
    </>
  ) : (
    <>
      We could not prove that running into {into} early costs anything: {points(price.gain)} points, but {range} all fit the {rounds}.
    </>
  )
}
