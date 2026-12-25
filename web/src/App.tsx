import { startTransition, useCallback, useMemo, useRef, useState } from 'react'
import { BriefPage } from './brief/BriefPage'
import { PrintAll } from './brief/PrintAll'
import { load, useData } from './data/load'
import type { Index, MapSheet } from './data/types'
import { useHash, type Asked, type View } from './data/view'
import { ProofPage } from './proof/ProofPage'
import { SoloPage } from './solo/SoloPage'

/** Cloud9 v NRG, the last match of the 2025 season. */
const OPENING = '2843069'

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
