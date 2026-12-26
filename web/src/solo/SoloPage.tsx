import { useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { useData } from '../data/load'
import type { Index, MapSheet, Solo } from '../data/types'
import { parse } from '../data/view'
import { useLanguage } from '../language/Languages'
import { Header } from '../night/controls'
import { useNames } from '../night/marks'
import { Night, type Scene } from '../night/Night'
import type { Speaker } from '../voice/speaker'
import { useSpeaker, useTongue } from '../voice/useSpeaker'
import { cut } from '../voice/words'
import { Asking, Attacking, Comparing, Playing, Stage, Waiting } from './scenes'
import { Ask, Attack, Orders, Reveal, Sit } from './steps'

/** What the browser remembers for its back button. Whoever comes back from another page sees the last question again. */
interface Kept {
  solo?: 'seat' | 'question'
}

/** The first page: one real round to play alone, before anybody explains anything. */
export function SoloPage({ index, maps }: { index: Index; maps: MapSheet[] }) {
  const t = useLanguage()
  const solo = useData<Solo>('solo.json')
  const sheet = maps.find((m) => m.id === solo.rehearsal.map)!
  const names = useNames()
  const [stage] = useState(() => new Stage(solo, sheet, names))
  useEffect(() => {
    stage.names = names
  }, [stage, names])

  const seats = useMemo(() => [stage.seat], [stage])
  const tongue = useTongue(seats)
  const speaker = useSpeaker({ waits: true })
  /** In parts, because nobody is in a hurry before the round: what to put down first, what next, and where to wait. */
  const setUp = useMemo(() => {
    const all = stage.part.setUp
    const things = stage.seat.setUp.length
    return [...stage.seat.setUp.map((_, i) => cut(all, 2 * i, 2 * i + 2)), cut(all, 2 * things)]
  }, [stage])
  useEffect(() => {
    setUp.forEach((part, i) => speaker.prepare(`setup-${i}`, part, tongue))
    speaker.prepare('round', stage.part.round, tongue)
  }, [speaker, stage, setUp, tongue])

  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const [scene, setScene] = useState<Scene>(() => ((history.state as Kept | null)?.solo === 'question' ? new Asking(stage, still) : new Waiting(stage, still)))
  // The round goes on when somebody changes the language in the middle of it, and the next words are in the new one.
  const spoken = useRef(tongue)
  useEffect(() => {
    spoken.current = tongue
  }, [tongue])
  const play = () => {
    // From here, the back button leads to the first page and not off the site.
    if (scene instanceof Waiting) history.pushState({ solo: 'seat' } satisfies Kept, '')
    const say = (part: number) => void speaker.play(`setup-${part}`, setUp[part]!, spoken.current)
    const playing: Playing = new Playing(
      stage,
      () => speaker.tick(),
      (event) => {
        if (event === 'placed') say(playing.drill.uses.length)
        if (event === 'pause') say(setUp.length - 1)
        if (event === 'round') void speaker.play('round', stage.part.round, spoken.current)
        if (event !== 'over') return
        speaker.stop()
        setScene(new Comparing(stage, playing.drill, still))
      },
    )
    setScene(playing)
    say(0)
  }

  const home = () => {
    speaker.stop()
    setScene(new Waiting(stage, still))
  }
  const back = useEffectEvent(() => {
    // Going to another page is a step in the same history.
    if (parse(window.location.hash).page === 'solo') home()
  })
  useEffect(() => {
    const popped = () => back()
    window.addEventListener('popstate', popped)
    return () => window.removeEventListener('popstate', popped)
  }, [])
  const ask = () => {
    history.replaceState({ solo: 'question' } satisfies Kept, '')
    setScene(new Asking(stage, still))
  }

  const opening = useRef<HTMLDivElement>(null)
  const plays = scene instanceof Playing
  return (
    <main className="bg-night text-cloud relative h-dvh overflow-hidden">
      <Night sheet={sheet} scene={scene} opening={opening} label={t.solo.map(sheet.id)} />
      {/* The words stand in the dark, whatever the map shows behind them. */}
      <div className="from-night pointer-events-none absolute inset-x-0 top-0 h-24 bg-linear-to-b to-transparent" />
      {!plays && <div className="from-night via-night/80 pointer-events-none absolute inset-y-0 left-0 hidden w-[56%] bg-linear-to-r via-60% to-transparent md:block" />}
      <Header onHome={home} className="pointer-events-none absolute inset-x-0 top-0 z-10 *:pointer-events-auto">
        <Sound speaker={speaker} />
      </Header>
      <div className={`pointer-events-none absolute inset-0 flex flex-col-reverse ${plays ? '' : 'md:flex-row'}`}>
        <section
          className={`from-night shrink-0 bg-linear-to-t to-transparent px-5 *:pointer-events-auto ${
            plays
              ? 'via-night/75 pt-12 pb-6 md:pb-8'
              : '-mt-12 max-h-[72%] overflow-y-auto from-75% pt-12 pb-7 md:mt-0 md:flex md:max-h-none md:w-[clamp(360px,42vw,640px)] md:flex-col md:justify-center-safe md:bg-none md:px-8 md:py-20'
          }`}
        >
          {scene instanceof Waiting && <Sit stage={stage} decks={index.rehearsals} onSit={play} />}
          {scene instanceof Playing && <Orders scene={scene} />}
          {scene instanceof Comparing && <Reveal stage={stage} scene={scene} onAgain={play} onAttack={() => setScene(new Attacking(stage))} />}
          {scene instanceof Attacking && <Attack stage={stage} scene={scene} onAsk={ask} />}
          {scene instanceof Asking && <Ask stage={stage} scene={scene} names={index.names} decks={index.rehearsals} />}
        </section>
        <div ref={opening} className="mt-14 min-h-0 grow md:my-8 md:mr-6" />
      </div>
    </main>
  )
}

function Sound({ speaker }: { speaker: Speaker }) {
  const t = useLanguage().solo
  const [on, setOn] = useState(!speaker.muted)
  return (
    <button
      type="button"
      aria-pressed={on}
      className="text-mist hover:text-cloud"
      onClick={() => {
        speaker.muted = on
        setOn(!on)
      }}
    >
      {on ? t.soundOn : t.soundOff}
    </button>
  )
}
