import { useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Index, MapSheet } from '../data/types'
import { deckHref, replaceHash, seatHref, type SeatView } from '../data/view'
import { onClock } from '../data/words'
import { useLanguage } from '../language/Languages'
import { BIG, Fuse, Header, isTouch, SMALL, Spoken } from '../night/controls'
import { useKeys, useLive } from '../night/live'
import { useNames } from '../night/marks'
import { Night } from '../night/Night'
import { leftOf, Part } from '../night/part'
import { RULES } from '../rehearsal'
import { Flaws } from '../rehearse/Flaws'
import { partIn, useDeck, type WrittenRound } from '../rehearse/written'
import type { Speaker, Tongue } from '../voice/speaker'
import { useSpeaker, useTongue } from '../voice/useSpeaker'
import { bigWords, cut } from '../voice/words'
import { useAwake } from './awake'
import { Guide } from './guide'

/** What somebody does with their phone in every round: hear what to put down, start the voice, and play on without it. */
type Step = 'rule' | 'ready' | 'setup' | 'round' | 'free'

interface SeatPageProps {
  maps: MapSheet[]
  warmUps: Index['warmUps']
  asked: SeatView
}

export function SeatPage({ maps, warmUps, asked }: SeatPageProps) {
  const t = useLanguage()
  const deck = useDeck(asked.deck, maps)
  if (deck.agents.length) return <Playing maps={maps} warmUps={warmUps} asked={asked} deck={deck} />
  // Somebody wrote it, and has not finished yet.
  return (
    <main className="bg-night text-cloud min-h-dvh">
      <Header />
      <div className="mx-auto max-w-xl px-5 md:px-8">
        <h1 className="text-[32px] leading-[1.1] font-black tracking-tight text-balance font-stretch-expanded ko:leading-[1.25]">{t.rehearse.own(deck.map)}</h1>
        <Flaws flaws={deck.flaws ?? []} />
      </div>
    </main>
  )
}

/** One seat, on the phone next to somebody's keyboard. The voice says it all. The screen is for whoever did not catch it. */
function Playing({ maps, warmUps, asked, deck }: SeatPageProps & { deck: WrittenRound }) {
  const t = useLanguage()
  const sheet = maps.find((m) => m.id === deck.map)!
  const seat = Math.max(0, deck.agents.indexOf(asked.agent))
  const agent = deck.agents[seat]!
  const parts = useMemo(() => deck.rounds.map((r) => new Part(r.seats[seat]!)), [deck, seat])
  const last = parts.length
  const number = Math.min(asked.round ?? 1, last)
  const part = parts[number - 1]!
  const { seat: orders } = part

  const tongue = useTongue(useMemo(() => parts.map((p) => p.seat), [parts]))
  const speaker = useSpeaker({ waits: false })
  const missing = useTracks(speaker, parts, number, tongue)
  // Whoever comes back in the middle of the evening has read the rules.
  const [step, setStep] = useState<Step>(asked.round || asked.now ? 'ready' : 'rule')
  useAwake(step !== 'rule')

  const setUp = (n: number, from = 0) => {
    if (n !== number) replaceHash(seatHref(asked.deck, agent, { round: n }))
    setStep('setup')
    return speaker.play(`${n}/setup`, parts[n - 1]!.setUp, tongue, from)
  }
  const begin = () => {
    void speaker.play(`${number}/round`, part.early, tongue)
    setStep('round')
  }
  const stop = () => {
    speaker.stop()
    setStep('setup')
  }

  /** Not every browser lets a page speak before somebody has touched it. */
  const speak = useEffectEvent(async () => {
    await speaker.prepare(`${number}/setup`, part.setUp, tongue).file.catch(() => {})
    if (!(await setUp(number))) setStep('ready')
  })
  useEffect(() => {
    if (asked.now) void speak()
  }, [asked.now])
  /** Then there is no game to wait for either. */
  const told = useLive(() => Boolean(asked.now) && step === 'setup' && speaker.tick() > part.told)
  const goOn = useEffectEvent(begin)
  useEffect(() => {
    if (told) goOn()
  }, [told])

  const second = () => speaker.tick() - RULES.lead
  const over = useLive(() => step === 'round' && second() >= RULES.ends)
  useEffect(() => {
    if (over) setStep('free')
  }, [over])

  const names = useNames()
  const before = step === 'ready' || step === 'setup'
  const scene = useMemo(
    () => new Guide(part, names, before ? 'before' : 'round', () => (before ? speaker.tick() : speaker.tick() - RULES.lead)),
    [part, names, before, speaker],
  )
  const map = useRef<HTMLDivElement>(null)

  if (step === 'rule') {
    const test = () => speaker.play('sample', sampleOf(parts), tongue)
    const easy = deck.flaws ? undefined : partIn(warmUps[`${deck.map}-${deck.side}`], agent)
    const warmUp = easy && seatHref(easy, agent, { then: asked.deck })
    return <Rule deck={deck} agent={agent} player={orders.player} missing={missing} warmUp={warmUp} onTest={test} onReady={() => setStep('ready')} />
  }

  const next = number < last ? number + 1 : 1
  const { then } = asked
  const main = {
    ready: { words: t.seat.setUp, act: () => setUp(number) },
    setup: { words: t.seat.go, when: t.seat.goWhen, act: begin },
    round: {},
    free: then
      ? { words: t.seat.real, act: () => (window.location.hash = seatHref(then, agent, { round: 1 })) }
      : { words: next > 1 ? t.seat.next(next) : t.seat.again, when: t.seat.nextWhen, act: () => setUp(next) },
  }[step]
  return (
    <main className="bg-night text-cloud flex h-dvh flex-col md:flex-row">
      <section className="flex min-h-0 shrink-0 flex-col px-5 pt-4 md:order-first md:w-[46%] md:justify-center md:px-10">
        <p className="text-mist flex justify-between gap-4 text-sm font-semibold tabular-nums">
          {t.seat.round(orders.player, agent, number, last)}
          <a href={deckHref('rehearse', then ?? asked.deck)} className="hover:text-cloud focus-visible:outline-cloud">
            {t.seat.leave}
          </a>
        </p>
        {step === 'ready' && <Words big={t.seat.ready} small={t.seat.readyWhy} />}
        {step === 'setup' && <Before part={part} speaker={speaker} onAgain={() => setUp(number, part.again(speaker.tick()))} />}
        {step === 'round' && <During part={part} second={second} onStop={stop} />}
        {step === 'free' && <Words big={next > 1 || then ? t.order.free : t.seat.last} small={then ? t.seat.warm : next > 1 ? t.seat.freeWhy : t.seat.lastWhy} />}
        <Main {...main} />
      </section>
      <div ref={map} className="relative -order-1 min-h-0 grow md:order-none">
        <Night sheet={sheet} scene={scene} opening={map} label={t.solo.map(sheet.id)} />
      </div>
    </main>
  )
}

/** The first words of the evening, to find out whether somebody hears them. */
const sampleOf = (parts: Part[]) => cut(parts[0]!.setUp, 0, 2)

/** Mixes all tracks of the evening, the ones needed first at first. Says how many are still missing. From then on the phone needs no connection. */
function useTracks(speaker: Speaker, parts: Part[], from: number, tongue: Tongue): number {
  const [done, setDone] = useState(0)
  const first = useRef(from)
  useEffect(() => {
    let left = false
    const all = async () => {
      setDone(0)
      speaker.prepare('sample', sampleOf(parts), tongue)
      const order = parts.map((_, i) => ((first.current - 1 + i) % parts.length) + 1)
      for (const n of order) {
        const { setUp, early } = parts[n - 1]!
        // One after the other: a phone has other things to do as well.
        await Promise.allSettled([speaker.prepare(`${n}/setup`, setUp, tongue).file, speaker.prepare(`${n}/round`, early, tongue).file])
        if (left) return
        setDone((d) => d + 1)
      }
    }
    void all()
    return () => {
      left = true
    }
  }, [speaker, parts, tongue])
  return parts.length - done
}

interface RuleProps {
  deck: WrittenRound
  agent: string
  player: string
  /** How many rounds the phone has not loaded yet. */
  missing: number
  /** Where a round is to get used to all this. */
  warmUp?: string
  onTest: () => void
  onReady: () => void
}

/** What somebody has to know who has just scanned the code. */
function Rule({ deck, agent, player, missing, warmUp, onTest, onReady }: RuleProps) {
  const t = useLanguage()
  const uses = deck.rounds.some((r) => r.seats.some((s) => s.agent === agent && (s.setUp.length > 0 || s.orders.some((o) => o.what))))
  const [tested, setTested] = useState(false)
  const test = () => {
    onTest()
    setTested(true)
  }
  return (
    <main className="bg-night text-cloud flex min-h-dvh flex-col">
      <Header />
      <div className="flex w-full max-w-xl grow flex-col justify-center-safe px-5 pb-8 md:mx-auto md:px-8">
        <h1 className="animate-rise text-[clamp(38px,11vw,64px)] leading-[1.02] font-black tracking-tight text-balance font-stretch-expanded ko:text-[clamp(32px,9.4vw,56px)] ko:leading-[1.2]">{t.seat.you(player, agent)}</h1>
        <p className="text-mist mt-4 text-[17px] leading-relaxed">{t.seat.how(agent, deck.name, deck.side, deck.map, deck.rounds.length, uses)}</p>
        <ol className="mt-6 space-y-3 text-[17px] leading-snug">
          {t.seat.rules(agent).map((rule, i) => (
            <li key={i} className="flex gap-3">
              <span className="text-you font-black tabular-nums">{i + 1}</span>
              <span>{rule}</span>
            </li>
          ))}
        </ol>
        <div className="mt-8 flex flex-col items-stretch gap-4 text-center">
          <button type="button" className={BIG} onClick={tested ? onReady : test}>
            {tested ? t.seat.heard : t.seat.test}
          </button>
          <p className="text-mist min-h-11 text-sm">
            {tested ? (
              <>
                {t.seat.silent}{' '}
                <button type="button" className={SMALL} onClick={test}>
                  {t.seat.testAgain}
                </button>
              </>
            ) : missing ? (
              t.seat.loading
            ) : (
              t.seat.loaded
            )}
          </p>
          {warmUp && (
            <p className="text-sm">
              {t.seat.new}{' '}
              <a className={SMALL} href={warmUp}>
                {t.seat.warmUp}
              </a>
            </p>
          )}
        </div>
      </div>
    </main>
  )
}

function Words({ big, small, children }: { big: string; small?: ReactNode; children?: ReactNode }) {
  return (
    <div className="min-h-[clamp(150px,24vh,230px)] pt-3">
      <Spoken words={big} className="text-[clamp(38px,11.5vw,56px)] leading-[1.04] text-balance md:text-[clamp(40px,4.4vw,68px)] ko:leading-[1.16]" />
      {children}
      {small && <p className="text-mist mt-2 text-[15px] text-balance md:text-lg">{small}</p>}
    </div>
  )
}

/** The setup, one thing after the other, and then where to wait. */
function Before({ part, speaker, onAgain }: { part: Part; speaker: Speaker; onAgain: () => void }) {
  const t = useLanguage()
  const { seat, known } = part
  const which = useLive(() => part.placing(speaker.tick()))
  const order = seat.setUp[which]
  const then = known.map((o) => bigWords(o, Infinity, t)).join(', ')
  return (
    <Words
      big={order ? t.order.put(order.what!, t.place(order.place)) : t.order.wait(t.place(seat.start.label))}
      small={
        <>
          {order ? t.solo.before(which, seat.setUp.length) : `${t.seat.say} ${then ? `${t.order.start}: ${then}` : t.seat.later}`}
          {' · '}
          <button type="button" className={SMALL} onClick={onAgain}>
            {t.seat.repeat}
          </button>
        </>
      }
    />
  )
}

/** The round, by the clock of the voice. */
function During({ part, second, onStop }: { part: Part; second: () => number; onStop: () => void }) {
  const t = useLanguage()
  const early = useLive(() => Math.max(0, Math.ceil(-second())))
  const which = useLive(() => part.orders.findLastIndex((o) => o.from <= second()))
  const seconds = useLive(() => Math.ceil((part.orders[which]?.until ?? 0) - second()))
  const clock = useLive(() => Math.max(0, Math.floor(second())))
  const now = part.orders[which]
  /** Once something is done they stay where they are, and the word for it leaves the screen a moment later. */
  const done = now && seconds <= (now.order.what ? -1 : 0)
  return (
    <Words
      big={early ? String(early) : now && !done ? bigWords(now.order, seconds, t) : t.order.wait(t.place(now?.order.place ?? part.seat.start.label))}
      small={
        <>
          {early ? t.seat.hands : `${onClock(clock)} · ${t.seat.listen}`}
          {' · '}
          <button type="button" className={SMALL} onClick={onStop}>
            {t.seat.stop}
          </button>
        </>
      }
    >
      <Fuse left={() => (second() < 0 ? -second() / RULES.lead : leftOf(part.current(second()), second()))} className="bg-cloud/10 my-3 h-3 w-full max-w-md rounded-full" />
    </Words>
  )
}

/** One button for everything, large enough to hit without looking. It keeps its place when there is nothing to press. */
function Main({ words = '–', when, act }: { words?: string; when?: string; act?: () => void }) {
  const [touch] = useState(isTouch)
  const t = useLanguage()
  useKeys({ act })
  return (
    <button type="button" onClick={act} disabled={!act} className={`${BIG} my-4 min-h-24 w-full md:max-w-md ${act ? '' : 'invisible'}`}>
      <span className="block text-[26px] leading-tight font-black">
        {words}
        {!touch && <kbd className="ml-3 rounded border border-current/50 px-1.5 py-0.5 align-middle font-sans text-xs font-semibold">{t.solo.space}</kbd>}
      </span>
      {when && <span className="block text-sm font-semibold">{when}</span>}
    </button>
  )
}
