import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { useData } from '../data/load'
import type { LeagueRecord, MapSheet, Practice, Rehearsal } from '../data/types'
import { deckHref } from '../data/view'
import { onClock } from '../data/words'
import { useLanguage } from '../language/Languages'
import { BIG, Header, SMALL } from '../night/controls'
import { useNames } from '../night/marks'
import { Night } from '../night/Night'
import { passFor, sizeOf } from '../rehearse/deck'
import { useDeck, type WrittenRound } from '../rehearse/written'
import { askedOf, countOf, metBy, type Asked, type Count } from './count'
import { useKept } from './kept'
import { Looking } from './scene'

/** After the evening: somebody goes through the replay and says for every order whether it was done. */
export function LookPage({ maps, name }: { maps: MapSheet[]; name: string }) {
  const t = useLanguage()
  const deck = useDeck(name, maps)
  const { practice } = useData<LeagueRecord>('record.json')
  const sheet = maps.find((m) => m.id === deck.map)!
  const [kept, keep] = useKept(name, deck.agents)
  const { seated, answers } = kept
  const asked = useMemo(() => askedOf(deck, seated), [deck, seated])
  const count = useMemo(() => countOf(asked, answers), [asked, answers])
  const open = (from: number) => {
    const next = asked.findIndex((a, i) => i >= from && answers[a.id] === undefined)
    return next < 0 ? asked.length : next
  }
  const [at, setAt] = useState(() => open(0))
  const one = asked[at]
  const silent = seated.filter((agent) => !asked.some((a) => a.agent === agent))

  const say = (done: 0 | 1) => {
    if (!one) return
    keep({ ...kept, answers: { ...answers, [one.id]: done } })
    setAt(at + 1)
  }
  const seat = (agent: string) => {
    keep({ ...kept, seated: seated.includes(agent) ? seated.filter((a) => a !== agent) : deck.agents.filter((a) => a === agent || seated.includes(a)) })
    setAt(0)
  }
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === '1') say(1)
    if (e.key === '2') say(0)
    if (e.key === 'Backspace' && at > 0) setAt(at - 1)
  })
  useEffect(() => {
    const press = (e: KeyboardEvent) => onKey(e)
    window.addEventListener('keydown', press)
    return () => window.removeEventListener('keydown', press)
  }, [])

  const names = useNames()
  const scene = useMemo(() => new Looking(sheet, names, one), [sheet, names, one])
  const map = useRef<HTMLDivElement>(null)
  return (
    <main className="bg-night text-cloud min-h-dvh lg:flex lg:h-dvh lg:overflow-hidden">
      <section className="relative flex h-[44dvh] min-h-[300px] flex-col lg:h-auto lg:min-w-0 lg:flex-1">
        <Night sheet={sheet} scene={scene} opening={map} label={t.look.map(sheet.id)} scrolls />
        <div className="from-night pointer-events-none absolute inset-x-0 top-0 h-24 bg-linear-to-b to-transparent" />
        <Header className="pointer-events-none relative z-10 *:pointer-events-auto" />
        <div ref={map} className="pointer-events-none mx-4 mb-4 min-h-0 grow" />
      </section>
      <aside className="bg-night-2 px-5 py-7 lg:w-[clamp(440px,39vw,640px)] lg:overflow-y-auto lg:px-9 lg:py-9">
        <h1 className="text-[clamp(28px,2.6vw,42px)] leading-[1.05] font-black tracking-tight text-balance font-stretch-expanded ko:leading-[1.2]">{t.look.title}</h1>
        <p className="text-mist mt-3 text-[15px] leading-relaxed">{t.look.intro}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label={t.look.who}>
          <span className="text-mist mr-1 text-sm">{t.look.who}</span>
          {deck.agents.map((agent) => (
            <button
              key={agent}
              type="button"
              aria-pressed={seated.includes(agent)}
              onClick={() => seat(agent)}
              className={`focus-visible:outline-cloud rounded-full border-2 px-3 py-1 text-sm font-bold ${seated.includes(agent) ? 'bg-cloud border-cloud text-night' : 'border-mist/40 text-mist line-through'}`}
            >
              {t.agent(agent)}
            </button>
          ))}
        </div>
        {silent.length > 0 && <p className="text-mist mt-2 text-sm">{t.look.walks(silent)}</p>}
        {one ? (
          <Question deck={deck} one={one} at={at} of={asked.length} said={answers[one.id]} onSay={say} onBack={at > 0 ? () => setAt(at - 1) : undefined} />
        ) : (
          <p className="mt-7 text-[22px] font-extrabold">{asked.length ? t.look.all : t.look.nobody}</p>
        )}
        {count.judged > 0 && <Result deck={deck} name={name} practice={practice} count={count} partners={seated.length} />}
        <p className="mt-7 flex flex-wrap gap-x-6 gap-y-2">
          {!one && asked.length > 0 && (
            <button type="button" className={SMALL} onClick={() => setAt(0)}>
              {t.look.again}
            </button>
          )}
          <a className={SMALL} href={deckHref('rehearse', name)}>
            {t.look.back}
          </a>
        </p>
      </aside>
    </main>
  )
}

interface QuestionProps {
  deck: Rehearsal
  one: Asked
  at: number
  of: number
  /** What somebody has said about it before. */
  said?: 0 | 1
  onSay: (done: 0 | 1) => void
  onBack?: () => void
}

function Question({ deck, one, at, of, said, onSay, onBack }: QuestionProps) {
  const t = useLanguage()
  const { order, between } = one
  const KEY = 'ml-2 rounded border border-current/50 px-1.5 py-0.5 text-xs font-semibold pointer-coarse:hidden'
  return (
    <section className="mt-7">
      <p className="text-you font-bold tabular-nums">{t.look.which(one.round + 1, deck.rounds.length, one.player, one.agent)}</p>
      <h2 aria-live="polite" className="mt-1 text-[clamp(26px,2.4vw,36px)] leading-tight font-black text-balance">
        {t.order.put(order.what!, t.place(order.place))}
      </h2>
      <p className="mt-1 text-lg">{between ? t.look.between(onClock(Math.floor(between[0])), onClock(Math.ceil(between[1]))) : t.look.before}</p>
      <div className="mt-4 flex gap-3">
        {([1, 0] as const).map((done) => (
          <button
            key={done}
            type="button"
            aria-pressed={said === done}
            onClick={() => onSay(done)}
            // Neither of the two looks like the right answer.
            className={`focus-visible:outline-cloud min-h-16 flex-1 rounded-2xl border-2 text-xl font-extrabold ${said === done ? 'border-you bg-you/15' : 'border-cloud/40 hover:bg-cloud/12'}`}
          >
            {done ? t.look.yes : t.look.no}
            <kbd className={KEY}>{done ? 1 : 2}</kbd>
          </button>
        ))}
      </div>
      <p className="text-mist mt-3 flex justify-between text-sm tabular-nums">
        {t.look.order(at + 1, of)}
        {onBack && (
          <button type="button" className={SMALL} onClick={onBack}>
            {t.look.undo}
          </button>
        )}
      </p>
    </section>
  )
}

interface ResultProps {
  deck: WrittenRound
  name: string
  practice: Practice
  count: Count
  partners: number
}

/** How many orders were done, and what the study says about a rehearsal like that. */
function Result({ deck, name, practice, count, partners }: ResultProps) {
  const t = useLanguage()
  const [copied, setCopied] = useState(false)
  const n = deck.rounds.length
  const share = count.done / count.judged
  const pass = passFor(practice, n, partners)
  const met = metBy(practice, n, partners, share)
  const similar = sizeOf(practice, n)?.similar.met
  /** The study only knows rehearsals of some sizes, and nothing about rounds that somebody made up. */
  const known = similar !== undefined && !deck.flaws
  const copy = () => {
    const seats = [...count.seats].map(([agent, [done, of]]) => `${agent} ${done}/${of}`)
    const rounds = count.rounds.map(([done, of]) => `${done}/${of}`)
    navigator.clipboard.writeText(`${name}: ${count.done}/${count.judged} (${count.of}); ${seats.join(', ')}; ${rounds.join(' ')}`).then(
      () => setCopied(true),
      () => setCopied(false),
    )
  }
  return (
    <section className="border-cloud/15 mt-8 border-t pt-5">
      <p className="flex items-baseline gap-3">
        <span className="text-[44px] leading-none font-black tabular-nums font-stretch-expanded">{Math.round(share * 100)}%</span>
        <span className="text-mist">{t.look.done(count.done, count.judged)}</span>
      </p>
      <ul className="text-mist mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm tabular-nums">
        {[...count.seats].map(([agent, [done, of]]) => (
          <li key={agent}>
            <span className="text-cloud font-semibold">{t.agent(agent)}</span> {t.habit.of(done, of)}
          </li>
        ))}
      </ul>
      {count.judged < count.of ? (
        <p className="text-mist mt-4 text-[15px]">{t.look.unfinished(count.of - count.judged)}</p>
      ) : (
        known && (
          <div className="text-mist mt-4 space-y-2 text-[15px] leading-relaxed">
            <p className="text-cloud text-lg font-bold">{pass === undefined ? t.look.never(partners) : share >= pass ? t.look.enough(pass, partners, n) : t.look.short(pass, partners, n)}</p>
            {met !== undefined && <p>{t.look.met(met, similar, practice.matches)}</p>}
            <p>{t.look.unproven}</p>
          </div>
        )
      )}
      <button type="button" className={`${BIG} mt-5 px-5! py-2.5! text-base!`} onClick={copy}>
        {copied ? t.look.copied : t.look.copy}
      </button>
    </section>
  )
}
