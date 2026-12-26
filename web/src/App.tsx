import { lazy, startTransition, useCallback, useMemo, useRef, useState } from 'react'
import { load, useData } from './data/load'
import type { Index, MapSheet } from './data/types'
import { useHash, type Asked, type View } from './data/view'

// Whoever opens a seat on a phone does not have to load the board of a coach.
const BriefPage = lazy(async () => ({ default: (await import('./brief/BriefPage')).BriefPage }))
const PrintAll = lazy(async () => ({ default: (await import('./brief/PrintAll')).PrintAll }))
const LookPage = lazy(async () => ({ default: (await import('./look/LookPage')).LookPage }))
const ProofPage = lazy(async () => ({ default: (await import('./proof/ProofPage')).ProofPage }))
const RehearsePage = lazy(async () => ({ default: (await import('./rehearse/RehearsePage')).RehearsePage }))
const SeatPage = lazy(async () => ({ default: (await import('./seat/SeatPage')).SeatPage }))
const SoloPage = lazy(async () => ({ default: (await import('./solo/SoloPage')).SoloPage }))
const WritePage = lazy(async () => ({ default: (await import('./write/WritePage')).WritePage }))

/** Cloud9 v NRG, the last match of the 2025 season. */
const OPENING = '2843069'
/** The made-up round that shows how to write one. */
const EXAMPLE = 'haven-defense'

// Every view needs these two, so they are on their way while we still ask for the language. Whoever uses them reports what goes wrong.
for (const file of ['index.json', 'maps.json']) load(file).catch(() => {})

export function App() {
  const [asked, setHash] = useHash()
  const index = useData<Index>('index.json')
  const maps = useData<MapSheet[]>('maps.json')
  switch (asked.page) {
    case 'solo':
      return <SoloPage index={index} maps={maps} />
    case 'proof':
      return <ProofPage index={index} />
    // Another rehearsal starts from the beginning, whatever the last one was in the middle of.
    case 'rehearse':
      return <RehearsePage key={asked.deck} maps={maps} name={asked.deck} />
    case 'seat':
      return <SeatPage key={[asked.deck, asked.agent, asked.now].join('/')} maps={maps} warmUps={index.warmUps} asked={asked} />
    case 'look':
      return <LookPage key={asked.deck} maps={maps} name={asked.deck} />
    // Whoever writes changes the address with every line, and must not lose their place on the page.
    case 'write':
      return <WritePage maps={maps} example={index.warmUps[EXAMPLE]!} asked={asked} />
    case 'brief':
      return <Briefs index={index} maps={maps} asked={asked} setHash={setHash} />
  }
}

type AskedBrief = Extract<Asked, { page: 'brief' }>

function Briefs({ index, maps, asked, setHash }: { index: Index; maps: MapSheet[]; asked: AskedBrief; setHash: (v: View, replace?: boolean) => void }) {
  const view = useMemo(() => complete(asked, index), [asked, index])

  /** Fetches first and switches then, so the page never blanks between two briefs. If somebody is faster than the network, their last click wins. */
  const clicks = useRef(0)
  const go = useCallback(
    (v: View, replace?: boolean) => {
      const click = ++clicks.current
      const show = () => click === clicks.current && startTransition(() => setHash(v, replace))
      load(v.match === 'next' ? `upcoming/${v.team}.json` : `fixture/${v.match}.json`).then(show, show)
    },
    [setHash],
  )

  const [printing, setPrinting] = useState(false)
  const printed = useCallback(() => setPrinting(false), [])

  return (
    <>
      <div className={`contents ${printing ? 'print:hidden' : ''}`}>
        <BriefPage index={index} maps={maps} view={view} go={go} onPrintAll={() => setPrinting(true)} />
      </div>
      {printing && <PrintAll index={index} maps={maps} view={view} onDone={printed} />}
    </>
  )
}

/** Fills the gaps of an address with sensible defaults. */
function complete(asked: AskedBrief, index: Index): View {
  const played = (id?: string) => index.fixtures.find((f) => f.id === id)
  const fixture = played(asked.match) ?? played(OPENING) ?? index.fixtures.at(-1)!
  const next = asked.match === 'next' && index.next.some((n) => n.team === asked.team)
  const team = next || fixture.teams.includes(asked.team ?? '') ? asked.team! : (fixture.teams.find((t) => !index.home.includes(t)) ?? fixture.teams[0]!)
  return {
    page: 'brief',
    match: next ? 'next' : fixture.id,
    team,
    map: asked.map,
    side: asked.side,
    mode: asked.mode ?? 'again',
    round: asked.round || 0,
  }
}
