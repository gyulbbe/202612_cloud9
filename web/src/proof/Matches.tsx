import type { Grade } from '../data/types'
import { useLanguage } from '../language/Languages'
import { Chart, Legend, scale } from './Chart'

/** One dot per match: how often we said a habit would show up, and how often it did. */
export function Matches({ grades, home, names }: { grades: Grade[]; home: string[]; names: Record<string, string> }) {
  const t = useLanguage()
  const { lock } = t.proof
  const ours = (g: Grade) => g.match.teams.some((id) => home.includes(id))
  const title = ({ match: { teams } }: Grade) => t.game(names[teams[0]!]!, names[teams[1]!]!)
  const top = Math.ceil(Math.max(...grades.map((g) => Math.max(g.expected, g.actual))) / 50) * 50
  const ticks = Array.from({ length: top / 50 + 1 }, (_, i) => i * 50)
  const sorted = grades.toSorted((a, b) => Number(ours(a)) - Number(ours(b)))
  return (
    <>
      <Legend
        items={[
          { name: lock.ours, swatch: 'bg-echo rounded-full' },
          { name: lock.others, swatch: 'bg-ink-3 rounded-full' },
        ]}
      />
      <Chart
        label={lock.label(grades.length)}
        height={(w) => Math.min(520, Math.max(300, w * 0.72))}
        table={{
          head: [lock.match, t.proof.said, t.proof.did],
          rows: grades
            .filter(ours)
            .toReversed()
            .map((g) => [`${title(g)}, ${t.date(g.match.date)}`, Math.round(g.expected), g.actual]),
        }}
      >
        {(w, h, tip) => {
          const x = scale(0, top, 40, w - 8)
          const y = scale(0, top, h - 42, 8)
          return (
            <>
              {ticks.map((n) => (
                <g key={n}>
                  <line x1={x(0)} x2={x(top)} y1={y(n)} y2={y(n)} className="stroke-line" />
                  <text x={x(0) - 8} y={y(n)} textAnchor="end" dominantBaseline="central" className="fill-ink-2">
                    {n}
                  </text>
                  <text x={x(n)} y={y(0) + 18} textAnchor="middle" className="fill-ink-2">
                    {n}
                  </text>
                </g>
              ))}
              <line x1={x(0)} y1={y(0)} x2={x(top)} y2={y(top)} className="stroke-ink" strokeWidth={1.5} strokeDasharray="4 4" />
              <text transform={`translate(${x(top * 0.9)} ${y(top * 0.9) + 22}) rotate(${(Math.atan2(y(1) - y(0), x(1) - x(0)) * 180) / Math.PI})`} textAnchor="end" className="fill-ink">
                {lock.diagonal}
              </text>
              <text x={x(top)} y={h - 4} textAnchor="end" className="fill-ink font-semibold">
                {lock.x}
              </text>
              <text x={x(0) + 8} y={y(top) + 4} dominantBaseline="hanging" className="fill-ink font-semibold">
                {lock.y}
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
                          {t.date(g.match.date)}
                          <br />
                          {lock.tip(Math.round(g.expected), g.actual)}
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
