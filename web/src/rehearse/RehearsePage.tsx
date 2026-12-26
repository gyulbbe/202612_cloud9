import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useData } from '../data/load'
import type { LeagueRecord, MapSheet, Practice, Rehearsal } from '../data/types'
import { deckHref, seatHref, writeHref } from '../data/view'
import { onClock, percent } from '../data/words'
import { useLanguage } from '../language/Languages'
import { BIG, Header, SMALL } from '../night/controls'
import { useLive } from '../night/live'
import { useNames } from '../night/marks'
import { Night } from '../night/Night'
import { briefOf, longestSetUp, minutesOf, passFor } from './deck'
import { Code } from './Code'
import { Flaws } from './Flaws'
import { Rehearsing } from './scene'
import { useDeck, type WrittenRound } from './written'

/** The evening before a match: five friends scan a code each, and the coach sees which rounds they will play. */
export function RehearsePage({ maps, name }: { maps: MapSheet[]; name: string }) {
  const t = useLanguage()
  const deck = useDeck(name, maps)
  const { flaws } = deck
  const { practice } = useData<LeagueRecord>('record.json')
  const sheet = maps.find((m) => m.id === deck.map)!
  const names = useNames()
  const longest = useMemo(() => longestSetUp(deck), [deck])
  const [round, setRound] = useState(0)
  const [seat, setSeat] = useState<string>()
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const scene = useMemo(() => new Rehearsing(sheet, deck, deck.rounds[round]!, names, still), [sheet, deck, round, names, still])
  useEffect(() => {
    scene.picked = seat
  }, [scene, seat])
  const map = useRef<HTMLDivElement>(null)

  return (
    <main className="bg-night text-cloud min-h-dvh lg:flex lg:h-dvh lg:overflow-hidden">
      <section className="relative flex h-[62dvh] min-h-[360px] flex-col lg:h-auto lg:min-w-0 lg:flex-1">
        <Night sheet={sheet} scene={scene} opening={map} label={t.rehearse.map(sheet.id)} scrolls />
        <div className="from-night pointer-events-none absolute inset-x-0 top-0 h-24 bg-linear-to-b to-transparent" />
        <Header className="pointer-events-none relative z-10 *:pointer-events-auto" />
        <div ref={map} className="pointer-events-none mx-4 min-h-0 grow md:mx-8" />
        <Rounds deck={deck} round={round} onRound={setRound} scene={scene} />
      </section>
      <aside className="bg-night-2 px-5 py-7 lg:w-[clamp(440px,39vw,640px)] lg:overflow-y-auto lg:px-9 lg:py-9">
        <h1 className="text-[clamp(30px,2.9vw,46px)] leading-[1.03] font-black tracking-tight text-balance font-stretch-expanded ko:leading-[1.2]">{flaws ? t.rehearse.own(deck.map) : t.rehearse.title(deck.name, deck.map)}</h1>
        <p className="text-mist mt-3 text-[16px] leading-relaxed">{flaws ? t.rehearse.ownIntro : t.rehearse.intro(deck.name, deck.rounds.length, minutesOf(deck.rounds.length))}</p>
        {flaws && flaws.length > 0 && <Flaws flaws={flaws} />}
        <p className="mt-3">
          <a className={SMALL} href={flaws ? writeHref(name) : briefOf(deck)}>
            {flaws ? t.write.change : t.rehearse.why}
          </a>
        </p>

        <Part number={1} title={flaws ? t.rehearse.ownSeats : t.rehearse.seats}>
          <p>
            {t.rehearse.who} <span className="pointer-coarse:hidden">{t.rehearse.scan}</span>
            <span className="hidden pointer-coarse:inline">{t.rehearse.tap}</span> {t.rehearse.apart}
          </p>
          <Seats deck={deck} name={name} onSeat={setSeat} />
        </Part>
        <Part number={2} title={t.rehearse.game}>
          <ul className="list-disc space-y-1.5 pl-5">
            {t.rehearse.settings(deck.map, deck.side, longest).map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </Part>
        {!flaws && <Picked deck={deck} name={name} round={round} onRound={setRound} practice={practice} />}
      </aside>
    </main>
  )
}

/** What only a coach should see: which rounds these are, why, and how to find out whether it worked. */
function Picked({ deck, name, round, onRound, practice }: { deck: Rehearsal; name: string; round: number; onRound: (i: number) => void; practice: Practice }) {
  const t = useLanguage()
  return (
    <>
      <Part number={3} title={t.rehearse.rounds}>
        <p>{t.rehearse.secret}</p>
        <ol className="mt-3 space-y-2">
          {deck.rounds.map((r, i) => {
            const film = deck.film[r.match]!
            return (
              <li key={i}>
                <button
                  type="button"
                  aria-pressed={i === round}
                  onClick={() => onRound(i)}
                  className={`focus-visible:outline-cloud w-full rounded-2xl border-2 px-4 py-2.5 text-left ${i === round ? 'border-you' : 'border-cloud/15 hover:border-cloud/40'}`}
                >
                  <span className="text-cloud font-bold">{t.rehearse.round(i + 1)}</span>{' '}
                  <span className="text-sm">{t.rehearse.source(film.against, t.date(film.match.date), r.number, r.won)}</span>
                  <span className="mt-1.5 flex flex-wrap gap-1.5 text-[13px] font-semibold">
                    {r.habits.map((h) => {
                      const { player, what } = deck.habits[h]!
                      return (
                        <span key={h} className="bg-echo-deep text-cloud rounded-full px-2.5 py-0.5">
                          {t.rehearse.habit(player, what)}
                        </span>
                      )
                    })}
                    {!r.habits.length && <span className="border-mist/50 rounded-full border px-2.5 py-0.5">{t.rehearse.none}</span>}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
        <p className="mt-3">
          <a className={SMALL} href={writeHref(`${deck.map}.${deck.side}`)}>
            {t.write.another}
          </a>
        </p>
        {deck.habits.length > 0 && <Dealt deck={deck} />}
      </Part>
      <Part number={4} title={t.rehearse.after}>
        <p>{t.rehearse.afterWhy(deck.rounds.length, passFor(practice, deck.rounds.length, deck.agents.length))}</p>
        <p className="mt-4">
          <a className={BIG} href={deckHref('look', name)}>
            {t.rehearse.count}
          </a>
        </p>
      </Part>
      <p className="border-cloud/15 text-mist mt-9 border-t pt-4 text-[13px]">
        {t.rehearse.data(deck.name, deck.from)} {t.page.country}
      </p>
    </>
  )
}

function Part({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <section className="text-mist mt-9 text-[15px] leading-relaxed">
      <h2 className="text-cloud mb-2 flex items-baseline gap-2.5 text-[22px] leading-tight font-extrabold">
        <span className="text-you tabular-nums">{number}</span>
        {title}
      </h2>
      {children}
    </section>
  )
}

/** Below the map: which round is running, and how far it is. */
function Rounds({ deck, round, onRound, scene }: { deck: Rehearsal; round: number; onRound: (i: number) => void; scene: Rehearsing }) {
  const t = useLanguage()
  const second = useLive(() => Math.floor(scene.at))
  const sources = deck.rounds.map(({ match, number, won }) => {
    const film = deck.film[match]
    return film ? t.rehearse.source(film.against, t.date(film.match.date), number, won) : t.rehearse.byHand
  })
  return (
    <div className="from-night relative z-10 flex flex-wrap items-center gap-x-4 gap-y-2 bg-linear-to-t to-transparent px-5 pt-4 pb-5 md:px-8 md:pb-7">
      <div className="flex gap-1.5" role="group" aria-label={t.rehearse.rounds}>
        {sources.map((source, i) => (
          <button
            key={i}
            type="button"
            aria-label={`${i + 1}, ${source}`}
            aria-pressed={i === round}
            onClick={() => onRound(i)}
            className={`focus-visible:outline-cloud size-10 rounded-full font-extrabold tabular-nums ${i === round ? 'bg-you text-night' : 'bg-cloud/12 hover:bg-cloud/25'}`}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <p className="text-mist text-sm">
        <span className="text-cloud mr-2 font-bold tabular-nums">{onClock(second)}</span>
        {sources[round]}
      </p>
    </div>
  )
}

const LOCAL = /^(localhost|127\.|\[?::1)/

/** One code for each seat, those with most to do first. Whoever has no phone at hand opens a seat right here. */
function Seats({ deck, name, onSeat }: { deck: WrittenRound; name: string; onSeat: (agent?: string) => void }) {
  const t = useLanguage()
  const here = window.location.href.replace(/#.*$/, '')
  const seats = deck.agents.map((agent, i) => ({ agent, player: deck.rounds[0]!.seats[i]!.player, href: seatHref(deck.only?.(agent) ?? name, agent) }))
  return (
    <>
      <ol className="my-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {seats.map(({ agent, player, href }) => (
          <li key={agent} onPointerEnter={() => onSeat(agent)} onPointerLeave={() => onSeat()}>
            <a
              href={href}
              onFocus={() => onSeat(agent)}
              onBlur={() => onSeat()}
              className="group bg-cloud text-night focus-visible:outline-you block rounded-2xl p-2 text-center leading-tight focus-visible:outline-4"
            >
              <Code address={here + href} className="w-full pointer-coarse:hidden" />
              <span className="block px-1 pt-0.5 pb-1.5 pointer-coarse:py-4">
                <span className="block text-[17px] font-black">{t.agent(agent)}</span>
                {player && <span className="block text-sm font-semibold">{player}</span>}
                <span className="mt-1 block text-[13px] underline underline-offset-2 opacity-70 group-hover:opacity-100">{t.rehearse.open}</span>
              </span>
            </a>
          </li>
        ))}
        {!deck.flaws && <li className="border-cloud/15 self-stretch rounded-2xl border-2 border-dashed p-3 text-[13px] leading-snug">{t.rehearse.fewer}</li>}
      </ol>
      {LOCAL.test(window.location.hostname) && <p className="border-you text-cloud mb-3 border-l-4 pl-3">{t.rehearse.local}</p>}
    </>
  )
}

/** Next to each other: how often we expect a habit, and how often it comes in these rounds. */
function Dealt({ deck }: { deck: Rehearsal }) {
  const t = useLanguage()
  return (
    <>
      <h3 className="text-cloud mt-6 text-[17px] font-bold">{t.rehearse.dealt}</h3>
      <p>{t.rehearse.dealtWhy}</p>
      <table className="mt-2 w-full">
        <thead>
          <tr className="text-left text-[13px]">
            <th className="py-1 font-medium">{t.watch.habits}</th>
            <th className="w-20 py-1 text-right font-medium">{t.rehearse.forecast}</th>
            <th className="w-24 py-1 text-right font-medium">{t.rehearse.here}</th>
          </tr>
        </thead>
        <tbody className="text-cloud tabular-nums">
          {deck.habits.map((h, i) => (
            <tr key={i} className="border-cloud/15 border-t">
              <td className="py-1.5 pr-2">
                {t.rehearse.habit(h.player, h.what)} <span className="text-mist text-sm">{t.place(h.place)}</span>
              </td>
              <td className="py-1.5 text-right font-bold">{percent(h.p)}</td>
              <td className="py-1.5 text-right">{t.habit.of(deck.rounds.filter((r) => r.habits.includes(i)).length, deck.rounds.length)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}
