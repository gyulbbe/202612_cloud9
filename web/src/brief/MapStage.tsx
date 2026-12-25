import { useEffect, useId, useMemo, type CSSProperties } from 'react'
import type { Default, MapSheet } from '../data/types'
import { abilityLingo, agentName, percent, placeLine, points, WALL_LENGTH } from '../data/words'
import type { LiveForecast } from '../engine'
import { Dots } from './Dots'
import type { Dot } from './film'
import { leadsTo, type Habit } from './model'
import { enlarged } from './paper'
import { isWorthSaying } from './setups'
import { legible, spread, TAG, tagSide, useFloor, useStage } from './stage'

interface Props {
  sheet: MapSheet
  habits: Habit[]
  /** Habits on agents that stayed home. */
  off: Set<string>
  forecasts: Map<string, LiveForecast>
  dots: Dot[]
  gathered: boolean
  heat: boolean
  spotlight?: { player: string; what: string }
  /** Everything else steps back. */
  active: readonly string[]
  onActive: (...keys: string[]) => void
  /** Win probability an early attack gives up per site, when there is proof. */
  costs?: number[]
  /** Habits that showed up in the round on screen. */
  happened: Set<string>
  round: number
  /** What the average team does, for teams we know nothing about. */
  defaults?: Default[]
  onSized?: () => void
}

const RING = 4.5

/** The floor plan, drawn from where players walked, with the film or the forecast on top. */
export function MapStage(p: Props) {
  const { sheet, habits, off, gathered } = p
  const floorId = `floor-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const stepsBack = (key: string) => p.active.length > 0 && !p.active.includes(key)
  const [ref, stage] = useStage(sheet.box)
  const floor = useFloor(sheet)
  useEffect(() => {
    if (stage.width > 0 && stage.height > 0) p.onSized?.()
  }, [stage.width, stage.height, p.onSized])
  // Glyphs keep their size on a laptop and shrink with the map on a phone.
  const size = Math.min(1, Math.max(0.68, stage.width / 620))
  const shown = useMemo(() => habits.filter((h) => !off.has(h.key) && (h.kind === 'own' || h.kind === 'plant')), [habits, off])

  const glyphs = useMemo(
    () =>
      spread(
        shown.map((h) => {
          const [x, y] = stage.at(...floor(h.spot.x, h.spot.y))
          return { key: h.key, x, y, r: size * (h.kind === 'plant' ? 11 : 13 + RING * Math.min(ringsOf(h), 3)), habit: h }
        }),
      ),
    [shown, stage, size, floor],
  )
  const standard = useMemo(
    () =>
      spread(
        (p.defaults ?? []).map((d, i) => {
          const [x, y] = stage.at(...floor(d.x, d.y))
          return { key: String(i), x, y, r: 12 * size, d, i }
        }),
      ),
    [p.defaults, stage, size, floor],
  )
  const callouts = useMemo(() => {
    // The big letters name the sites. On a phone there is no room for more.
    if (stage.width <= 560) return []
    const here = <T extends { x: number; y: number }>(c: T) => {
      const [x, y] = stage.at(c.x, c.y)
      return { ...c, x, y }
    }
    const named = sheet.callouts.filter((c) => !/ (Site|Spawn)$/.test(c.label)).map(here)
    return legible(named, sheet.sites.map(here).map(({ x, y }) => ({ x, y, w: 44 * size, h: 36 * size })))
  }, [sheet, stage, size])
  const targets = useMemo(() => {
    const by = new Map(glyphs.map((g) => [g.key, [g.x, g.y] as [number, number]]))
    return habits.map((h) => by.get(h.key) ?? stage.at(h.spot.x, h.spot.y))
  }, [glyphs, habits, stage])

  return (
    <div ref={ref} className="absolute inset-0 print:scale-(--on-paper)" style={{ '--on-paper': enlarged(stage, sheet.box) } as CSSProperties}>
      {stage.width > 0 && (
        <>
          <svg aria-hidden className="absolute inset-0 size-full overflow-visible" viewBox={`0 0 ${stage.width} ${stage.height}`}>
            <g transform={`translate(${stage.left} ${stage.top}) scale(${stage.scale})`} fillRule="evenodd">
              <path d={sheet.floor[0]} className="fill-ink/15" transform="translate(70 120)" />
              <path d={sheet.floor[0]} className="fill-cloud stroke-ink" strokeWidth={1.6 / stage.scale} strokeLinejoin="round" />
              <path d={sheet.floor[1]} className="fill-sky/12" />
              <path d={sheet.floor[2]} className="fill-sky/16" />
            </g>
            {callouts.map((c) => (
              <text key={c.label} x={c.x} y={c.y} textAnchor="middle" dominantBaseline="central" className="fill-ink/50 text-[10px] font-medium">
                {c.label}
              </text>
            ))}
            <clipPath id={floorId}>
              <path d={sheet.floor[0]} clipRule="evenodd" transform={`translate(${stage.left} ${stage.top}) scale(${stage.scale})`} />
            </clipPath>
            <g clipPath={`url(#${floorId})`} className={`transition-opacity duration-500 print:transition-none print:delay-0 ${gathered ? 'opacity-100 delay-500' : 'opacity-0'}`}>
              {glyphs.map(({ habit: h, fromX, fromY }) => {
                const length = WALL_LENGTH[h.spot.what]
                if (length === undefined || h.spot.aim === undefined) return null
                return (
                  <line
                    key={h.key}
                    x2={length * stage.scale}
                    transform={`translate(${fromX} ${fromY}) rotate(${h.spot.aim})`}
                    className={`stroke-echo transition-opacity ${stepsBack(h.key) ? 'opacity-10' : 'opacity-40'}`}
                    strokeWidth={6 * size}
                  />
                )
              })}
            </g>
            {sheet.sites.map((s, i) => {
              const [x, y] = stage.at(s.x, s.y)
              const cost = p.costs?.[i]
              return (
                <g key={s.label} transform={`translate(${x} ${y}) scale(${size})`} className="font-stretch-expanded">
                  <text textAnchor="middle" dominantBaseline="central" className="fill-ink/85 text-[44px] font-black">
                    {s.label}
                  </text>
                  {gathered && cost !== undefined && isWorthSaying(cost) && (
                    <g className="animate-rise print:animate-none" transform={`translate(0 ${TAG.away * tagSide({ x, y }, [...glyphs, ...standard], size)})`}>
                      <rect x={-TAG.w / 2} y={-TAG.h / 2} width={TAG.w} height={TAG.h} rx={TAG.h / 2} className="fill-ink" />
                      <text textAnchor="middle" dominantBaseline="central" className="fill-cloud text-[13px] font-bold font-stretch-normal">
                        {points(cost)} pts early
                      </text>
                    </g>
                  )}
                </g>
              )
            })}
          </svg>

          <Dots stage={stage} dots={p.dots} targets={targets} gathered={gathered} spotlight={p.spotlight} heat={p.heat} floor={sheet.floor[0]} />

          <svg
            role="group"
            aria-label="Habits on the map"
            viewBox={`0 0 ${stage.width} ${stage.height}`}
            className={`absolute inset-0 size-full transition-opacity duration-500 print:transition-none print:delay-0 ${gathered ? 'opacity-100 delay-500' : 'pointer-events-none opacity-0'}`}
          >
            {glyphs.map(({ habit, x, y, fromX, fromY }) => (
              <g key={habit.key}>
                {Math.hypot(x - fromX, y - fromY) > 6 && (
                  <>
                    <line x1={fromX} y1={fromY} x2={x} y2={y} className={habit.kind === 'plant' ? 'stroke-ink' : 'stroke-echo'} strokeWidth={1.25} />
                    <circle cx={fromX} cy={fromY} r={3} className={habit.kind === 'plant' ? 'fill-ink' : 'fill-echo'} />
                  </>
                )}
                {p.active.length === 1 && p.active[0] === habit.key && <TellArrow habit={habit} sheet={sheet} from={[x, y]} at={stage.at} />}
              </g>
            ))}
            {glyphs.map(({ habit, x, y }) => (
              <g
                key={habit.key}
                data-mark={habit.key}
                transform={`translate(${x} ${y}) scale(${size})`}
                className={`cursor-pointer transition-opacity duration-200 ${stepsBack(habit.key) ? 'opacity-35' : ''}`}
                onPointerEnter={() => p.onActive(habit.key)}
                onPointerLeave={() => p.onActive()}
              >
                {p.happened.has(habit.key) && <circle key={p.round} r={20} className="fill-echo/60 animate-ripple" />}
                {habit.kind === 'plant' ? (
                  <Plant label={habit.spot.what} />
                ) : (
                  <Echo number={habit.number} rings={ringsOf(habit)} chance={p.forecasts.get(habit.key)!.probability} aim={habit.spot.aim} />
                )}
                <circle r={24} className="fill-transparent">
                  <title>{`${habit.who}, ${habit.what}, ${habit.spot.place}: ${p.forecasts.get(habit.key)!.percent}%`}</title>
                </circle>
              </g>
            ))}
            {standard.map(({ d, i, x, y }) => (
              <g key={i} transform={`translate(${x} ${y}) scale(${size})`}>
                <circle r={12} strokeWidth={2} strokeDasharray="4 3" className="fill-cloud stroke-ink" />
                <text textAnchor="middle" dominantBaseline="central" className="fill-ink text-[12px] font-extrabold">
                  {i + 1}
                </text>
                <title>{`${agentName(d.agent)} ${abilityLingo(d.what)} ${placeLine(d.what, d.place)}: ${percent(d.rate)} of rounds, league-wide`}</title>
              </g>
            ))}
          </svg>
        </>
      )}
    </div>
  )
}

/** Matches in which the habit was seen. */
const ringsOf = (h: Habit) => h.spot.tape.filter((t) => t.rounds.includes('1')).length

/** One ring for every match in which they did it. The disc is full when we expect it again and hollow when we lean that way. */
function Echo({ number, rings, chance, aim }: { number: number; rings: number; chance: number; aim?: number }) {
  const full = chance >= 0.5
  const edge = 13 + RING * Math.min(rings, 5)
  return (
    <g className="font-stretch-expanded">
      {aim !== undefined && <path d={`M${edge + 3} -6 L${edge + 13} 0 L${edge + 3} 6z`} transform={`rotate(${aim})`} className="fill-echo" />}
      {Array.from({ length: Math.min(rings, 5) }, (_, i) => (
        <circle key={i} r={13 + RING * (i + 1)} className="stroke-echo fill-none" strokeWidth={1.6} opacity={0.75 - i * 0.12} />
      ))}
      <circle r={13} className={full ? 'stroke-echo-deep fill-echo-deep' : 'stroke-echo fill-cloud'} strokeWidth={2.5} />
      <text textAnchor="middle" dominantBaseline="central" className={`text-[13px] font-extrabold ${full ? 'fill-cloud' : 'fill-ink'}`}>
        {number}
      </text>
    </g>
  )
}

function Plant({ label }: { label: string }) {
  return (
    <g>
      <rect x={-9} y={-9} width={18} height={18} rx={3} transform="rotate(45)" className="fill-cloud stroke-ink" strokeWidth={2} />
      <text textAnchor="middle" dominantBaseline="central" className="fill-ink text-[11px] font-extrabold">
        {label}
      </text>
    </g>
  )
}

/** Once this lands, this is where the round goes. */
function TellArrow({ habit, sheet, from, at }: { habit: Habit; sheet: MapSheet; from: [number, number]; at: (x: number, y: number) => [number, number] }) {
  const tellId = `tell-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`
  const lead = leadsTo(habit.spot.tell)
  if (!lead) return null
  const site = sheet.sites.find((s) => s.label === lead.site)!
  const [x, y] = at(site.x, site.y)
  const [dx, dy] = [x - from[0], y - from[1]]
  const d = Math.hypot(dx, dy)
  if (d < 90) return null
  const [ux, uy] = [dx / d, dy / d]
  const start = [from[0] + ux * 34, from[1] + uy * 34] as const
  const end = [x - ux * 34, y - uy * 34] as const
  const bend = [(start[0] + end[0]) / 2 - uy * d * 0.14, (start[1] + end[1]) / 2 + ux * d * 0.14] as const
  return (
    <g className="pointer-events-none">
      <defs>
        <marker id={tellId} viewBox="0 0 8 8" refX={6} refY={4} markerWidth={5} markerHeight={5} orient="auto-start-reverse">
          <path d="M0 0 8 4 0 8z" className="fill-ink" />
        </marker>
      </defs>
      <path d={`M${start}Q${bend} ${end}`} className="stroke-ink fill-none" strokeWidth={3} markerEnd={`url(#${tellId})`} />
      <g transform={`translate(${bend})`}>
        <rect x={-40} y={-13} width={80} height={26} rx={13} className="fill-ink" />
        <text textAnchor="middle" dominantBaseline="central" className="fill-cloud text-[13px] font-bold">
          {lead.site} {percent(lead.chance)}
        </text>
      </g>
    </g>
  )
}
