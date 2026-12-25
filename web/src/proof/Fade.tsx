import type { FamilyRecord } from '../data/types'
import { useLanguage } from '../language/Languages'
import { Chart, Legend, scale } from './Chart'

const TIMES = [0, 5, 10, 20, 30, 45]
const share = (v: number) => `${(v * 100).toFixed(1)}%`

/** How long what we know about a defender lasts once the barriers drop. */
export function Fade({ families }: { families: FamilyRecord[] }) {
  const { label, site, place, into, seconds } = useLanguage().proof.fade
  const lines = [
    { id: 'guards', name: site, stroke: 'stroke-echo', fill: 'fill-echo', swatch: 'bg-echo' },
    { id: 'defense-position', name: place, stroke: 'stroke-league', fill: 'fill-league', swatch: 'bg-league' },
  ]
  const by = new Map(families.map((f) => [f.id, f.skill]))
  const at = (line: string, t: number) => by.get(`${line}-${t}`)!
  return (
    <>
    <Legend items={lines} />
    <Chart
      label={label}
      height={(w) => Math.min(400, Math.max(280, w * 0.5))}
      table={{ head: [into, ...lines.map((l) => l.name)], rows: TIMES.map((t) => [seconds(t), ...lines.map((l) => share(at(l.id, t)))]) }}
    >
      {(w, h, tip) => {
        const x = scale(0, 45, 44, w - 20)
        const y = scale(0, 0.06, h - 34, 14)
        return (
          <>
            {[0, 0.02, 0.04, 0.06].map((v) => (
              <g key={v}>
                <line x1={x(0)} x2={x(45)} y1={y(v)} y2={y(v)} className={v ? 'stroke-line' : 'stroke-ink'} />
                <text x={x(0) - 10} y={y(v)} textAnchor="end" dominantBaseline="central" className="fill-ink-2">
                  {v * 100}%
                </text>
              </g>
            ))}
            {TIMES.map((t) => (
              <text key={t} x={x(t)} y={h - 10} textAnchor="middle" className="fill-ink-2">
                {seconds(t)}
              </text>
            ))}
            {lines.map((l) => (
              <g key={l.id}>
                <path d={`M${TIMES.map((t) => `${x(t)} ${y(at(l.id, t))}`).join('L')}`} className={`${l.stroke} fill-none`} strokeWidth={2} strokeLinejoin="round" />
                {TIMES.map((t) => (
                  <circle key={t} cx={x(t)} cy={y(at(l.id, t))} r={4.5} strokeWidth={2} className={`${l.fill} stroke-cloud`} />
                ))}
              </g>
            ))}
            {TIMES.map((t, i) => {
              const from = i ? (x(TIMES[i - 1]!) + x(t)) / 2 : x(t) - 12
              const to = i < TIMES.length - 1 ? (x(t) + x(TIMES[i + 1]!)) / 2 : x(t) + 12
              return (
                <rect
                  key={t}
                  x={from}
                  y={0}
                  width={to - from}
                  height={h}
                  className="fill-transparent"
                  onPointerEnter={() =>
                    tip({
                      x: x(t),
                      y: y(at('guards', t)),
                      body: (
                        <>
                          <b className="font-semibold">{seconds(t)}</b>
                          {lines.map((l) => (
                            <span key={l.id} className="block">
                              {l.name}: {share(at(l.id, t))}
                            </span>
                          ))}
                        </>
                      ),
                    })
                  }
                />
              )
            })}
          </>
        )
      }}
    </Chart>
    </>
  )
}
