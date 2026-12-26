import { useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from 'react'
import { flushSync } from 'react-dom'
import type { MapSheet, Side } from '../data/types'
import { deckHref, replaceHash, seatHref, writeHref, type WriteView } from '../data/view'
import { capital, onClock } from '../data/words'
import { useLanguage } from '../language/Languages'
import { BIG, Header, SMALL } from '../night/controls'
import { useLive } from '../night/live'
import { useNames } from '../night/marks'
import { Night } from '../night/Night'
import { metersTo } from '../night/walker'
import { RULES, slug, type Spot } from '../rehearsal'
import { useDeck } from '../rehearse/written'
import { AGENTS, canPlace, canUse, canWalk, changed, deckOf, empty, going, isSame, kitOf, lineOf, open, placing, recast, START, turned, without, type Draft, type Line, type Part } from './draft'
import { Writing } from './scene'

const PLUGIN = 'https://github.com/gyulbbe/202612_cloud9/tree/main/plugin'
const SIDES: Side[] = ['defense', 'attack']
/** Every second at which something can be done: 0 when the round starts, and then until everybody plays as they like. */
const SECONDS = Array.from({ length: RULES.ends + 1 }, (_, second) => second)

const FIELD = 'bg-night border-cloud/25 hover:border-cloud/60 focus-visible:outline-you h-11 w-full min-w-0 rounded-xl border px-2.5 text-[15px] text-ellipsis'
const PILL = 'focus-visible:outline-cloud rounded-full px-4 py-2 text-[15px] font-bold'
const ROW = 'grid grid-cols-[4.75rem_minmax(0,1fr)_minmax(0,1.2fr)_2rem] items-center gap-2'

/** Not everything is on film. Here a coach writes down what they have seen, and five friends can play it a minute later. */
export function WritePage({ maps, example, asked }: { maps: MapSheet[]; example: string; asked: WriteView }) {
  const t = useLanguage()
  const [draft, setDraft] = useState(() => open(asked.deck, example))
  const seatIn = ({ parts }: Draft) => Math.max(0, parts.findIndex((p) => p.agent === asked.agent))
  const [seat, setSeat] = useState(() => seatIn(draft))
  /** The line that a touch on the map changes. */
  const [active, setActive] = useState(START)

  const [known, setKnown] = useState(asked.deck)
  // What somebody writes is in the address right away. When it says something else, they went back, or have pasted another one.
  if (asked.deck !== known) {
    setKnown(asked.deck)
    const other = open(asked.deck, example)
    if (!isSame(other, draft)) {
      setDraft(other)
      setSeat(seatIn(other))
      setActive(START)
    }
  }

  const name = deckOf(draft)
  const deck = useDeck(name, maps)
  const sheet = maps.find((m) => m.id === draft.map)!
  const part = draft.parts[seat]!
  const flaws = deck.flaws!

  const isExample = (round: Draft) => isSame(round, open('', example))
  const remember = (next: Draft, at: number) => replaceHash(writeHref(isExample(next) ? '' : deckOf(next), next.parts[at]!.agent))
  const write = (next: Draft) => {
    setDraft(next)
    remember(next, seat)
  }
  const rewrite = (next: Part) => write({ ...draft, parts: draft.parts.map((p, i) => (i === seat ? next : p)) })
  const change = (id: number, to: Omit<Partial<Line>, 'id'>) => {
    setActive(id)
    rewrite(changed(part, id, to))
  }
  const add = (next: Part, lines: 'setUp' | 'orders') => {
    setActive(next[lines].at(-1)!.id)
    rewrite(next)
  }
  const picker = useRef<HTMLSelectElement>(null)
  const sit = (at: number) => {
    flushSync(() => {
      setSeat(at)
      setActive(START)
    })
    remember(draft, at)
    // The button that was clicked is gone.
    picker.current?.focus({ preventScroll: true })
  }
  /** On another map, no place has the same name. The back button leads to the round as it was. */
  const move = (map: string) => (window.location.hash = writeHref(deckOf(empty(map, draft.side, draft.parts.map((p) => p.agent)))))

  const names = useNames()
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const scene = useMemo(() => new Writing(sheet, deck, names, still), [sheet, deck, names, still])
  const point = useEffectEvent((to: Spot) => {
    const nearest = sheet.callouts.toSorted((a, b) => metersTo(a, to) - metersTo(b, to))[0]!
    change(active, { place: slug(nearest.label) })
  })
  const place = placeOf(part, active)
  useEffect(() => {
    scene.picked = part.agent
    scene.spot = sheet.callouts.find((c) => slug(c.label) === place)
    scene.onTap = (to) => point(to)
  }, [scene, sheet, part, place])
  const map = useRef<HTMLDivElement>(null)
  const second = useLive(() => Math.floor(scene.at))

  const wrong = draft.parts.map((p) => p.agent).filter((agent) => flaws.some((f) => f.agent === agent))
  const row: Omit<RowProps, 'line' | 'why'> = { part, active, places: sheet.callouts.map((c) => c.label), onActive: setActive, onChange: change, onRemove: (id: number) => rewrite(without(part, id)) }
  const why = (id: number) => flaws.filter((f) => f.agent === part.agent && lineOf(part, f.line) === id).map((f) => capital(t.rehearse.flaw(f)))

  return (
    <main className="bg-night text-cloud min-h-dvh lg:flex lg:h-dvh lg:overflow-hidden">
      <section className="relative flex h-[56dvh] min-h-[340px] flex-col lg:h-auto lg:min-w-0 lg:flex-1">
        <Night sheet={sheet} scene={scene} opening={map} label={t.write.map(sheet.id)} scrolls />
        <div className="from-night pointer-events-none absolute inset-x-0 top-0 h-24 bg-linear-to-b to-transparent" />
        <Header className="pointer-events-none relative z-10 *:pointer-events-auto" />
        <div ref={map} className="pointer-events-none mx-4 min-h-0 grow md:mx-8" />
        <p className="from-night text-mist pointer-events-none relative z-10 bg-linear-to-t to-transparent px-5 pt-4 pb-5 text-sm md:px-8 md:pb-7">
          <span className="text-cloud mr-2 font-bold tabular-nums">{onClock(second)}</span>
          {t.write.point}
        </p>
      </section>
      <aside className="bg-night-2 px-5 py-7 lg:w-[clamp(460px,41vw,660px)] lg:overflow-y-auto lg:px-9 lg:py-9">
        <h1 className="text-[clamp(28px,2.3vw,40px)] leading-[1.05] font-black tracking-tight text-balance font-stretch-expanded ko:leading-[1.2]">{t.write.title}</h1>
        <p className="text-mist mt-3 text-[16px] leading-relaxed">
          {t.write.intro} {isExample(draft) && t.write.example}{' '}
          <a className={SMALL} href={writeHref(`${draft.map}.${draft.side}`)}>
            {t.write.empty}
          </a>
        </p>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <label className="mr-2">
            <span className="sr-only">{t.header.map}</span>
            <select value={draft.map} onChange={(e) => move(e.target.value)} className={`${FIELD} font-bold`}>
              {maps.map((m) => (
                <option key={m.id} value={m.id}>
                  {t.map(m.id)}
                </option>
              ))}
            </select>
          </label>
          {SIDES.map((side) => (
            <Pill key={side} on={side === draft.side} onClick={() => write(turned(draft, side))}>
              {capital(t.doing[side])}
            </Pill>
          ))}
        </div>

        <h2 className="mt-6 text-lg leading-tight font-extrabold">{t.write.five}</h2>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {draft.parts.map(({ agent }, i) =>
            i === seat ? (
              <select
                key={i}
                ref={picker}
                aria-label={t.write.plays}
                value={agent}
                onChange={(e) => write(recast(draft, seat, e.target.value))}
                className={`${PILL} bg-you text-night *:bg-night *:text-cloud cursor-pointer`}
              >
                {AGENTS.map((a) => (
                  <option key={a} value={a}>
                    {t.agent(a)}
                  </option>
                ))}
              </select>
            ) : (
              <Pill key={i} on={false} onClick={() => sit(i)}>
                {t.agent(agent)}
                {wrong.includes(agent) && (
                  <span className="text-you ml-1.5">
                    !<span className="sr-only"> {t.write.flawed([agent])}</span>
                  </span>
                )}
              </Pill>
            ),
          )}
        </div>

        {!kitOf(part.agent).length && <p className="text-mist mt-3 text-sm">{t.write.walker(part.agent)}</p>}
        <Lines title={t.write.before} onAdd={canPlace(part) ? () => add(placing(part), 'setUp') : undefined} add={t.write.putDown}>
          {part.setUp.map((line) => (
            <Row key={line.id} {...row} line={line} why={why(line.id)} />
          ))}
          <Row key={START} {...row} line={{ id: START, place: part.start }} why={why(START)} />
        </Lines>
        <Lines title={t.write.during} onAdd={canWalk(part) || canUse(part) ? () => add(going(part), 'orders') : undefined} add={t.write.order}>
          {part.orders.map((line) => (
            <Row key={line.id} {...row} line={line} why={why(line.id)} />
          ))}
        </Lines>

        <p className="text-mist mt-8 text-[13px] leading-relaxed">
          {t.write.keep}{' '}
          {t.write.code((words) => (
            <a className="underline" href={PLUGIN}>
              {words}
            </a>
          ))}
        </p>
        {/* The answer to every change stays in sight, however long the round gets. */}
        <div className="border-cloud/15 bg-night-2 mt-5 border-t pt-3 lg:sticky lg:-bottom-9 lg:-mx-9 lg:-mb-9 lg:px-9 lg:pb-5">
          <p role="status" className={`text-[15px] ${wrong.length ? 'text-you font-semibold' : 'text-mist'}`}>
            {wrong.length ? t.write.flawed(wrong) : t.write.fine}
          </p>
          <div className="mt-2.5 flex min-h-14 flex-wrap items-center gap-x-6 gap-y-4">
            {/* Nobody is asked to do what a person cannot do. */}
            {!wrong.length && (
              <a className={BIG} href={deckHref('rehearse', name)}>
                {t.write.codes}
              </a>
            )}
            <a className={SMALL} href={seatHref(deck.only!(part.agent), part.agent, { now: '1' })}>
              {t.write.hear(part.agent)}
            </a>
          </div>
        </div>
      </aside>
    </main>
  )
}

/** Where a line is done. Missing for what is used on the way, and for a walk that leads nowhere yet. */
const placeOf = ({ start, setUp, orders }: Part, id: number) => (id === START ? start : [...setUp, ...orders].find((l) => l.id === id)?.place)

const Pill = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) => (
  <button type="button" aria-pressed={on} onClick={onClick} className={`${PILL} ${on ? 'bg-you text-night' : 'bg-cloud/12 hover:bg-cloud/25'}`}>
    {children}
  </button>
)

/** Some lines under a title, and a button for one more. There is none when it would be too much for one person. */
function Lines({ title, add, onAdd, children }: { title: string; add: string; onAdd?: () => void; children: ReactNode }) {
  return (
    <section className="mt-5">
      <h3 className="text-mist text-sm font-semibold">{title}</h3>
      <ol className="mt-0.5">{children}</ol>
      {onAdd && (
        <button type="button" onClick={onAdd} className={`${SMALL} mt-1.5 text-[15px]`}>
          + {add}
        </button>
      )}
    </section>
  )
}

interface RowProps {
  line: Line
  part: Part
  active: number
  places: string[]
  /** What nobody could do about it. */
  why: string[]
  onActive: (id: number) => void
  onChange: (id: number, to: Omit<Partial<Line>, 'id'>) => void
  onRemove: (id: number) => void
}

/** When, what and where. */
function Row({ line, part, active, places, why, onActive, onChange, onRemove }: RowProps) {
  const t = useLanguage()
  const { id, at, what, place } = line
  const timed = at !== undefined
  const known = places.some((p) => slug(p) === place)
  return (
    <li onFocus={() => onActive(id)} onPointerDown={() => onActive(id)} className={`-mx-2 rounded-2xl px-2 py-1.5 ${id === active ? 'bg-cloud/8' : ''}`}>
      <div className={ROW}>
        {timed && (
          <select aria-label={t.write.clock} value={at} onChange={(e) => onChange(id, { at: Number(e.target.value) })} className={`${FIELD} tabular-nums`}>
            {SECONDS.map((s) => (
              <option key={s} value={s}>
                {onClock(s)}
              </option>
            ))}
          </select>
        )}
        {id === START ? (
          <span className="col-span-2 px-2.5 font-semibold">{t.write.wait}</span>
        ) : (
          <select aria-label={t.write.what} value={what ?? ''} onChange={(e) => onChange(id, { what: e.target.value || undefined })} className={`${FIELD} ${timed ? '' : 'col-span-2'}`}>
            {timed && (
              <option value="" disabled={what !== undefined && !canWalk(part)}>
                {t.write.walk}
              </option>
            )}
            {kitOf(part.agent).map((ability) => (
              <option key={ability} value={ability} disabled={timed && what === undefined && !canUse(part)}>
                {capital(t.ability(ability))}
              </option>
            ))}
          </select>
        )}
        <select aria-label={t.write.where} value={place ?? ''} onChange={(e) => onChange(id, { place: e.target.value || undefined })} className={`${FIELD} ${place ? '' : 'text-mist'}`}>
          {timed && <option value="">{what ? t.write.here : t.write.nowhere}</option>}
          {place && !known && <option value={place}>{place}</option>}
          {places.map((p) => (
            <option key={p} value={slug(p)}>
              {t.place(p)}
            </option>
          ))}
        </select>
        {id !== START && (
          <button type="button" aria-label={t.write.remove} onClick={() => onRemove(id)} className="text-mist hover:text-cloud focus-visible:outline-cloud grid size-8 place-items-center rounded-full text-lg">
            ×
          </button>
        )}
      </div>
      {why.map((words) => (
        <p key={words} className="text-you mt-1.5 px-2.5 text-sm font-semibold">
          {words}
        </p>
      ))}
    </li>
  )
}
