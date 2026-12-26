import { useMemo, useState, type ReactNode } from 'react'
import { deckHref } from '../data/view'
import { daysBetween, onClock } from '../data/words'
import { useLanguage } from '../language/Languages'
import { BIG, Fuse, isTouch, SMALL, Spoken } from '../night/controls'
import { useKeys, useLive } from '../night/live'
import { leftOf } from '../night/part'
import { briefOf, nameOf } from '../rehearse/deck'
import { RULES } from '../rehearsal'
import { bigWords } from '../voice/words'
import { PAUSE, type Asking, type Attacking, type Comparing, type Playing, type Stage } from './scenes'

/** What stands next to the map, step by step. */

function Title({ children }: { children: ReactNode }) {
  return <h1 className="animate-rise text-[31px] leading-[1.02] font-black tracking-tight text-balance font-stretch-expanded md:text-[clamp(36px,4.2vw,66px)] ko:leading-[1.18]">{children}</h1>
}
function Text({ children }: { children: ReactNode }) {
  return <p className="animate-rise text-mist mt-3 max-w-[46ch] text-[15px] leading-relaxed md:mt-4 md:text-lg">{children}</p>
}
function Row({ children }: { children: ReactNode }) {
  return <div className="animate-rise mt-5 flex flex-wrap items-center gap-x-6 gap-y-4 md:mt-6">{children}</div>
}

/** Whoever has no time to play finds the rest from here. [decks] are the rehearsals to open. */
export function Sit({ stage, decks, onSit }: { stage: Stage; decks: string[]; onSit: () => void }) {
  const t = useLanguage().solo
  const deck = nameOf(stage.solo.rehearsal)
  return (
    <>
      <Title>{t.title}</Title>
      <Text>{t.you(<span className="text-you font-bold">{t.dot}</span>)}</Text>
      <Row>
        <button type="button" className={BIG} onClick={onSit}>
          {t.sit}
        </button>
        <span className="text-mist text-sm">{t.sound}</span>
      </Row>
      <p className="animate-rise mt-5 flex flex-wrap gap-x-6 gap-y-3 md:mt-7">
        <a className={SMALL} href={briefOf(stage.solo.rehearsal)}>
          {t.why}
        </a>
        {decks.includes(deck) && (
          <a className={SMALL} href={deckHref('rehearse', deck)}>
            {t.five}
          </a>
        )}
      </p>
    </>
  )
}

/** What the voice says, for the eyes: one order at a time, as big as the page allows. */
export function Orders({ scene }: { scene: Playing }) {
  const t = useLanguage()
  const { drill } = scene
  const { seat } = drill
  const [touch] = useState(isTouch)
  const phase = useLive(() => scene.phase)
  const placed = useLive(() => drill.uses.length)
  const alone = useLive(() => drill.alone)
  const there = useLive(() => scene.there)
  const second = useLive(() => (scene.phase === 'round' ? Math.floor(scene.second) : 0))
  const which = useLive(() => seat.orders.indexOf(scene.current?.order ?? seat.orders[-1]!))
  const seconds = useLive(() => (scene.current ? Math.ceil(scene.current.until - scene.second) : 0))
  const ready = useLive(() => (scene.phase === 'round' ? drill.ready(scene.second)?.what : undefined))
  const pause = useLive(() => (scene.phase === 'pause' ? Math.max(1, Math.ceil(PAUSE - scene.second)) : 0))
  useKeys({ steer: (dx, dy) => scene.steer(dx, dy), act: () => scene.act() })

  const before = phase === 'setup'
  const goal = before ? seat.setUp[placed] : seat.orders[which]
  const wait = t.order.wait(t.place(seat.start.label))
  const big = !goal ? wait : before ? t.order.put(goal.what!, t.place(goal.place)) : bigWords(goal, seconds, t)
  const hint = alone
    ? t.solo.alone(touch)
    : pause
      ? t.solo.starts(pause)
      : before
        ? there
          ? t.solo.press(touch)
          : t.solo.steer(touch)
        : !goal
          ? t.solo.listen
          : goal.what
            ? ready
              ? t.solo.onNow(touch)
              : ''
            : there
              ? t.solo.stay
              : t.solo.follow
  const action = before ? goal?.what : goal?.what && ready

  return (
    <div className="mx-auto flex max-w-3xl flex-col items-center text-center text-shadow-[0_0_14px_var(--color-night)]">
      <p className="text-mist text-sm font-semibold tabular-nums">{before || pause ? t.solo.before(placed, seat.setUp.length) : onClock(second)}</p>
      <Spoken words={big} className="mt-1 text-[34px] leading-tight md:text-[52px]" />
      <Fuse left={() => leftOf(scene.current, scene.second)} className="mt-3 h-1.5 w-72 max-w-full" />
      <p className="text-mist mt-2 min-h-11 text-[15px] text-balance md:min-h-6 md:text-base">{hint}</p>
      <button
        type="button"
        // The space bar does the same everywhere on the page, so the button does not need the focus.
        tabIndex={-1}
        onPointerDown={(e) => {
          e.preventDefault()
          scene.act()
        }}
        className={`mt-3 min-w-56 rounded-full border-2 px-8 py-3 text-lg font-extrabold transition-colors ${
          !action ? 'invisible' : before && !there ? 'border-mist/40 text-mist' : 'bg-you border-you text-night text-shadow-none'
        }`}
      >
        {action ? t.order.use(action) : '–'}
        {!touch && <kbd className="ml-3 rounded border border-current/50 px-1.5 py-0.5 font-sans text-xs font-semibold">{t.solo.space}</kbd>}
      </button>
    </div>
  )
}

export function Reveal({ stage, scene, onAgain, onAttack }: { stage: Stage; scene: Comparing; onAgain: () => void; onAttack: () => void }) {
  const t = useLanguage()
  const { seat, round, solo } = stage
  const film = solo.rehearsal.film[round.match]!
  const marks = useMemo(() => scene.drill.marks, [scene])
  /** Nobody gets praise for what the app has done. */
  const { mine } = scene.drill
  const [first, second] = mine ? [onAttack, onAgain] : [onAgain, onAttack]
  return (
    <>
      <p className="text-you animate-rise mb-2 font-bold md:mb-3 md:text-lg">{t.solo.real}</p>
      <Title>{mine ? t.solo.played(seat.player) : t.solo.watched(seat.player)}</Title>
      <Text>{t.solo.when(solo.rehearsal.name, stage.sheet.id, solo.rehearsal.side, film.against, t.date(film.match.date), round.number)}</Text>
      <ul className="animate-rise mt-4 max-w-md md:mt-5">
        {[...seat.setUp, ...seat.orders.filter((o) => o.what)].map((o, i) => (
          <li key={i} className="border-cloud/15 flex items-baseline gap-3 border-t py-1.5 md:py-2">
            <span className="font-bold">{t.order.use(o.what!)}</span>
            <span className="text-mist text-sm">{t.place(o.place)}</span>
            {mine && <span className={`ml-auto tabular-nums ${marks[i]!.result === 'DONE' ? '' : 'text-you'}`}>{t.solo.off(marks[i]!.meters ?? undefined, marks[i]!.seconds ?? undefined)}</span>}
          </li>
        ))}
      </ul>
      {mine && <p className="animate-rise text-mist mt-1 max-w-md text-[13px] md:mt-2 md:text-sm">{t.solo.key(seat.player, RULES.meters, RULES.seconds)}</p>}
      <Row>
        <button type="button" className={BIG} onClick={first}>
          {mine ? t.solo.attack : t.solo.yours}
        </button>
        <button type="button" className={SMALL} onClick={second}>
          {mine ? t.solo.again : t.solo.attack}
        </button>
      </Row>
    </>
  )
}

export function Attack({ stage, scene, onAsk }: { stage: Stage; scene: Attacking; onAsk: () => void }) {
  const t = useLanguage()
  const [touch] = useState(isTouch)
  const met = useLive(() => scene.met !== undefined)
  const over = useLive(() => scene.over)
  const second = useLive(() => Math.floor(scene.second))
  useKeys({ steer: (dx, dy) => scene.steer(dx, dy) })
  const m = met ? scene.met! : undefined
  const next = m && stage.round.seats[m.seat]!.orders.find((o) => o.what && o.at! > m.second)
  return (
    <>
      <Title>{m ? t.solo.met(m.who.player, t.place(m.place)) : over ? t.solo.nobody : t.solo.otherSide}</Title>
      <Text>
        {m
          ? next
            ? t.solo.next(m.who.player, next.what!, t.place(next.place), Math.max(1, Math.round(next.at! - m.second)))
            : t.solo.stood(m.who.player, m.who.agent, Math.round(m.second))
          : over
            ? t.solo.nobodySaw
            : t.solo.asThen(stage.solo.rehearsal.name)}
      </Text>
      {!over && (
        <p className="animate-rise text-mist mt-4">
          <span className="text-cloud mr-3 font-bold tabular-nums">{onClock(second)}</span>
          {t.solo.roam(touch)}
        </p>
      )}
      <Row>
        <button type="button" className={over ? BIG : SMALL} onClick={onAsk}>
          {over ? t.solo.question : t.solo.skip}
        </button>
      </Row>
    </>
  )
}

/** Asks what somebody has noticed. After that, [decks] are the rehearsals to open. */
export function Ask({ stage, scene, names, decks }: { stage: Stage; scene: Asking; names: Record<string, string>; decks: string[] }) {
  const t = useLanguage()
  const { rehearsal: r, answers, seen } = stage.solo
  const habit = r.habits[stage.solo.habit]!
  const guessed = useLive(() => scene.guess !== undefined)
  const told = useLive(() => scene.told)
  const over = told >= answers.length
  const { right } = scene
  const usual = [...seen].filter((c) => c === '1').length
  const film = r.film[stage.round.match]!
  const opponent = names[r.match!.teams.find((id) => id !== r.team)!]!
  const deck = nameOf(r)
  return (
    <>
      <Title>{over ? t.solo.result(right.n, answers.length, right.place && t.place(right.place)) : t.solo.where(habit.player, habit.what)}</Title>
      {!guessed && <Text>{t.solo.later(daysBetween(film.match.date, r.match!.date), r.name, r.side, r.map, opponent, answers.length)}</Text>}
      {guessed && (
        <ol className="mt-5 flex flex-wrap gap-1.5" aria-label={t.seenIn(usual, answers.length)}>
          {answers.map((_, i) => (
            <li
              key={i}
              className={`grid size-9 place-items-center rounded-lg text-sm font-bold tabular-nums ${
                i >= told ? 'bg-cloud/8 text-mist' : seen[i] === '1' ? 'bg-cloud text-night' : 'border-mist/60 text-mist border-2'
              }`}
            >
              {i + 1}
            </li>
          ))}
        </ol>
      )}
      {over && (
        <>
          <Text>{t.solo.said(habit.player, habit.what, t.place(habit.place), usual, answers.length, habit.p, habit.league)}</Text>
          <p className="animate-rise text-mist mt-3 text-sm">
            {t.solo.one}{' '}
            <a className={SMALL} href="#/proof">
              {t.solo.all}
            </a>
          </p>
          {decks.includes(deck) && <Text>{t.solo.friends}</Text>}
          <Row>
            {decks.includes(deck) && (
              <a className={BIG} href={deckHref('rehearse', deck)}>
                {t.solo.five}
              </a>
            )}
            <a className={decks.includes(deck) ? SMALL : BIG} href={briefOf(r)}>
              {t.solo.why}
            </a>
          </Row>
        </>
      )}
    </>
  )
}
