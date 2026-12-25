import type { Bin, FamilyRecord } from '../data/types'
import { percent } from '../data/words'
import { useLanguage } from '../language/Languages'
import { Chart, Legend, scale } from './Chart'

/** The kinds of habits that end up as numbers on a brief. */
const PRINTED = ['defense-setup', 'attack-setup', 'plant-spot']

/** Bins of several kinds of habits taken together. */
function merge(all: Bin[][]): Bin[] {
  return all[0]!.map((_, i) => {
    const bins = all.map((b) => b[i]!).filter((b) => b.rounds > 0)
    const rounds = bins.reduce((n, b) => n + b.rounds, 0)
    const mean = (key: 'said' | 'was') => bins.reduce((n, b) => n + b[key] * b.rounds, 0) / rounds
    return { said: mean('said'), was: mean('was'), rounds }
  })
}

/** Said against happened, for the forecast and for plain counting. */
export function Honesty({ families }: { families: FamilyRecord[] }) {
  const t = useLanguage().proof
  const printed = families.filter((f) => PRINTED.includes(f.id))
  const lines = [
    { name: t.forecast, bins: merge(printed.map((f) => f.bins)), stroke: 'stroke-echo', fill: 'fill-echo', swatch: 'bg-echo' },
    { name: t.film, bins: merge(printed.map((f) => f.filmBins)), stroke: 'stroke-ink-3', fill: 'fill-ink-3', swatch: 'bg-ink-3' },
  ]
  return (
    <>
      <Legend items={lines} />
      <Chart
        label={t.honesty.label}
        height={(w) => Math.min(480, Math.max(300, w * 0.66))}
        table={{
          head: t.honesty.head,
          rows: lines[0]!.bins.map((b, i) => [t.honesty.between(i * 10, i * 10 + 10), percent(b.was), percent(lines[1]!.bins[i]!.was)]),
        }}
      >
        {(w, h, tip) => {
          const x = scale(0, 1, 48, w - 14)
          const y = scale(0, 1, h - 44, 10)
          return (
            <>
              {[0, 0.25, 0.5, 0.75, 1].map((p) => (
                <g key={p}>
                  <line x1={x(0)} x2={x(1)} y1={y(p)} y2={y(p)} className={p ? 'stroke-line' : 'stroke-ink'} />
                  <text x={x(0) - 8} y={y(p)} textAnchor="end" dominantBaseline="central" className="fill-ink-2">
                    {percent(p)}
                  </text>
                  <text x={x(p)} y={y(0) + 18} textAnchor="middle" className="fill-ink-2">
                    {percent(p)}
                  </text>
                </g>
              ))}
              <line x1={x(0)} y1={y(0)} x2={x(1)} y2={y(1)} className="stroke-ink" strokeWidth={1.5} strokeDasharray="4 4" />
              <text x={x(1)} y={h - 4} textAnchor="end" className="fill-ink font-semibold">
                {t.honesty.x}
              </text>
              <text x={x(0) + 8} y={y(1)} dominantBaseline="hanging" className="fill-ink font-semibold">
                {t.honesty.y}
              </text>
              {lines.toReversed().map((l) => (
                <g key={l.name}>
                  <path d={`M${l.bins.map((b) => `${x(b.said)} ${y(b.was)}`).join('L')}`} className={`${l.stroke} fill-none`} strokeWidth={2} strokeLinejoin="round" />
                  {l.bins.map((b) => (
                    <circle
                      key={b.said}
                      cx={x(b.said)}
                      cy={y(b.was)}
                      r={5}
                      strokeWidth={2}
                      className={`${l.fill} stroke-cloud`}
                      onPointerEnter={() =>
                        tip({ x: x(b.said), y: y(b.was), body: t.honesty.tip(l.name, b.said, b.was, b.rounds) })
                      }
                      onPointerLeave={() => tip()}
                    />
                  ))}
                </g>
              ))}
            </>
          )
        }}
      </Chart>
    </>
  )
}
