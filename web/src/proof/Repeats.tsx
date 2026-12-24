import type { FamilyRecord } from '../data/types'
import { Chart, Legend, scale } from './Chart'

const YES = ['pistol-weapon', 'full-buy-weapon', 'defense-setup', 'attack-setup', 'plant-spot', 'defense-operator-buyer', 'guards-5', 'setup-site']
const NO = ['after-plant', 'defense-operator-10', 'attack-first-death', 'attack-pace', 'attack-late', 'attacked-site']

const share = (v: number) => `${v < 0 ? '−' : ''}${Math.abs(v * 100).toFixed(1)}%`
const within = (v: number, w: number) => `${share(v)} ± ${(w * 100).toFixed(1)}`

/** What a team's film tells you beyond the league average, once by plain counting and once by our forecast. */
export function Repeats({ families }: { families: FamilyRecord[] }) {
  const by = new Map(families.map((f) => [f.id, f]))
  const rows = [...YES, ...NO].map((id) => by.get(id)!)
  const step = 38
  return (
    <>
      <Legend
        items={[
          { name: 'Our forecast', swatch: 'bg-echo' },
          { name: 'Percentages counted from film', swatch: 'bg-ink-3' },
        ]}
      />
      <Chart
        label="For each kind of tendency, how much better than the league average the next match was predicted by our forecast and by percentages counted from film."
        height={(w) => rows.length * (w < 560 ? step + 16 : step) + 88}
        table={{
          head: ['Tendency', 'Forecast', 'Film'],
          rows: families.toSorted((a, b) => b.skill - a.skill).map((f) => [f.title, within(f.skill, f.skillWithin), within(f.film, f.filmWithin)]),
        }}
      >
        {(w, h, tip) => {
          const narrow = w < 560
          const row = narrow ? step + 16 : step
          const left = narrow ? 8 : 268
          const x = scale(-0.06, 0.16, left, w - 48)
          const y = (i: number) => 26 + i * row + (i >= YES.length ? 34 : 0)
          const bar = (v: number, at: number, look: string) => (
            <path d={barPath(x(0), x(v), at, 9)} className={look} />
          )
          return (
            <>
              {[-0.05, 0.05, 0.1, 0.15].map((t) => (
                <line key={t} x1={x(t)} x2={x(t)} y1={18} y2={h - 26} className="stroke-line" />
              ))}
              {[-0.05, 0, 0.05, 0.1, 0.15].map((t) => (
                <text key={t} x={x(t)} y={h - 8} textAnchor="middle" className="fill-ink-2">
                  {t === 0 ? '0' : `${t < 0 ? '−' : '+'}${Math.abs(t * 100)}%`}
                </text>
              ))}
              <text x={x(0) - 8} y={8} textAnchor="end" className="fill-ink font-semibold">
                worse
              </text>
              <text x={x(0) + 8} y={8} className="fill-ink font-semibold">
                better than the league average
              </text>
              <line x1={x(0)} x2={x(0)} y1={18} y2={h - 26} className="stroke-ink" strokeWidth={1.5} />
              {rows.map((f, i) => (
                <g key={f.id} onPointerMove={() => tip({ x: x(0.05), y: y(i), body: `${f.title}: forecast ${share(f.skill)}, film ${share(f.film)}` })}>
                  <rect x={0} y={y(i) - 4} width={w} height={row} className="fill-transparent" />
                  <text x={narrow ? 8 : left - 28} y={narrow ? y(i) + 8 : y(i) + 11} textAnchor={narrow ? 'start' : 'end'} dominantBaseline="central" strokeWidth={5} className="fill-ink stroke-cloud text-sm font-medium [paint-order:stroke]">
                    {f.title}
                  </text>
                  <g transform={`translate(0 ${narrow ? 18 : 0})`}>
                    {bar(f.skill, y(i) + 1, 'fill-echo')}
                    {bar(f.film, y(i) + 12, 'fill-ink-3')}
                    <text x={x(Math.max(f.skill, 0)) + 6} y={y(i) + 6} dominantBaseline="central" className="fill-ink font-semibold">
                      {share(f.skill)}
                    </text>
                  </g>
                </g>
              ))}
              <text x={narrow ? 8 : left - 28} y={y(YES.length) - 19} textAnchor={narrow ? 'start' : 'end'} className="fill-ink font-extrabold">
                Does not carry over
              </text>
              <line x1={0} x2={w} y1={y(YES.length) - 10} y2={y(YES.length) - 10} className="stroke-ink" />
            </>
          )
        }}
      </Chart>
    </>
  )
}

/** A bar with a square foot on the zero line and a rounded far end. */
function barPath(from: number, to: number, y: number, h: number): string {
  const d = Math.sign(to - from)
  const r = Math.min(4, Math.abs(to - from))
  if (Math.abs(to - from) < 0.5) return ''
  return `M${from} ${y}H${to - d * r}Q${to} ${y} ${to} ${y + r}V${y + h - r}Q${to} ${y + h} ${to - d * r} ${y + h}H${from}Z`
}
