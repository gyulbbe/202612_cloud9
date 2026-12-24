import type { Grade } from '../data/types'
import { longDate } from '../data/words'
import { Chart, Legend, scale } from './Chart'

/** One dot per match: how often we said a habit would show up, and how often it did. */
export function Matches({ grades, home, names }: { grades: Grade[]; home: string[]; names: Record<string, string> }) {
  const ours = (g: Grade) => g.match.teams.some((t) => home.includes(t))
  const title = (g: Grade) => g.match.teams.map((t) => names[t]).join(' v ')
  const top = Math.ceil(Math.max(...grades.map((g) => Math.max(g.expected, g.actual))) / 50) * 50
  const ticks = Array.from({ length: top / 50 + 1 }, (_, i) => i * 50)
  const sorted = grades.toSorted((a, b) => Number(ours(a)) - Number(ours(b)))
  return (
    <>
      <Legend
        items={[
          { name: 'Matches of Cloud9 and Cloud9 GC', swatch: 'bg-echo rounded-full' },
          { name: 'All other matches', swatch: 'bg-ink-3 rounded-full' },
        ]}
      />
      <Chart
        label={`${grades.length} matches. The number of times we said habits would show up against the number of times they did. The dots lie along the diagonal.`}
        height={(w) => Math.min(520, Math.max(300, w * 0.72))}
        table={{
          head: ['Match', 'We said', 'They did'],
          rows: grades
            .filter(ours)
            .toReversed()
            .map((g) => [`${title(g)}, ${longDate(g.match.date)}`, Math.round(g.expected), g.actual]),
        }}
      >
        {(w, h, tip) => {
          const x = scale(0, top, 40, w - 8)
          const y = scale(0, top, h - 42, 8)
          return (
            <>
              {ticks.map((t) => (
                <g key={t}>
                  <line x1={x(0)} x2={x(top)} y1={y(t)} y2={y(t)} className="stroke-line" />
                  <text x={x(0) - 8} y={y(t)} textAnchor="end" dominantBaseline="central" className="fill-ink-2">
                    {t}
                  </text>
                  <text x={x(t)} y={y(0) + 18} textAnchor="middle" className="fill-ink-2">
                    {t}
                  </text>
                </g>
              ))}
              <line x1={x(0)} y1={y(0)} x2={x(top)} y2={y(top)} className="stroke-ink" strokeWidth={1.5} strokeDasharray="4 4" />
              <text transform={`translate(${x(top * 0.98)} ${y(top * 0.98) + 16}) rotate(${(Math.atan2(y(1) - y(0), x(1) - x(0)) * 180) / Math.PI})`} textAnchor="end" className="fill-ink">
                exactly as said
              </text>
              <text x={x(top)} y={h - 4} textAnchor="end" className="fill-ink font-semibold">
                times we said it would happen
              </text>
              <text x={x(0) + 8} y={y(top) + 4} dominantBaseline="hanging" className="fill-ink font-semibold">
                times it happened
              </text>
              {sorted.map((g) => (
                <circle
                  key={g.match.id}
                  cx={x(g.expected)}
                  cy={y(g.actual)}
                  r={ours(g) ? 5.5 : 4}
                  strokeWidth={ours(g) ? 1.5 : 0.75}
                  className={`stroke-cloud ${ours(g) ? 'fill-echo' : 'fill-ink-3/55'} hover:stroke-ink`}
                  onPointerEnter={() =>
                    tip({
                      x: x(g.expected),
                      y: y(g.actual),
                      body: (
                        <>
                          <b className="font-semibold">{title(g)}</b>
                          <br />
                          {longDate(g.match.date)}
                          <br />
                          said {Math.round(g.expected)}, did {g.actual}
                        </>
                      ),
                    })
                  }
                  onPointerLeave={() => tip()}
                />
              ))}
            </>
          )
        }}
      </Chart>
    </>
  )
}
