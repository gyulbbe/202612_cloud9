import type { AnswerRecord } from '../data/types'
import { agentName, capital, points } from '../data/words'
import { Chart, scale } from './Chart'

const AGENTS = ['cypher', 'killjoy', 'vyse', 'chamber', 'deadlock', 'sage', 'viper']
const name = (a: AnswerRecord) => `${AGENTS.includes(a.subject) ? `${agentName(a.subject)}'s setup` : capital(a.subject.replaceAll('-', ' '))}, ${a.tempo}`

/** Every idea we tested for punishing a setup, with the range the truth is likely to be in. */
export function Answers({ answers }: { answers: AnswerRecord[] }) {
  const rows = answers.toSorted((a, b) => a.gain - b.gain)
  const row = 17
  return (
    <Chart
      label={`${rows.length} ranges for the effect of attacking into a setup on the chance to win the round. One of them, Cypher’s setup in the first 35 seconds, is clearly below zero and held in both halves of the data.`}
      height={rows.length * row + 62}
      table={{
        head: ['Attacking into', 'Points', 'Range (95%)', 'Rounds into it', 'Rounds elsewhere'],
        rows: rows.map((a) => [name(a), points(a.gain), `${points(a.low)} to ${points(a.high)}`, a.intoRounds.toLocaleString('en'), a.awayRounds.toLocaleString('en')]),
      }}
    >
      {(w, h, tip) => {
        const left = Math.min(220, Math.max(188, w * 0.4))
        const x = scale(-0.24, 0.24, left, w - 10)
        const y = (i: number) => 34 + i * row
        const clamp = (v: number) => Math.min(0.24, Math.max(-0.24, v))
        return (
          <>
            {[-0.2, -0.1, 0.1, 0.2].map((t) => (
              <line key={t} x1={x(t)} x2={x(t)} y1={20} y2={h - 26} className="stroke-line" />
            ))}
            <line x1={x(0)} x2={x(0)} y1={20} y2={h - 26} className="stroke-ink" strokeWidth={1.5} />
            {[-0.2, -0.1, 0, 0.1, 0.2].map((t) => (
              <text key={t} x={x(t)} y={h - 8} textAnchor="middle" className="fill-ink-2">
                {t ? points(t) : '0'}
              </text>
            ))}
            <text x={x(0) - 8} y={10} textAnchor="end" className="fill-ink font-semibold">
              costs rounds
            </text>
            <text x={x(0) + 8} y={10} className="fill-ink font-semibold">
              wins rounds
            </text>
            {rows.map((a, i) => (
              <g
                key={a.subject + a.tempo}
                onPointerEnter={() =>
                  tip({
                    x: x(a.gain),
                    y: y(i),
                    body: (
                      <>
                        <b className="font-semibold">{name(a)}</b>
                        <br />
                        {points(a.gain)} points ({points(a.low)} to {points(a.high)}), {(a.intoRounds + a.awayRounds).toLocaleString('en')} rounds
                      </>
                    ),
                  })
                }
              >
                <rect x={0} y={y(i) - row / 2} width={w} height={row} className="hover:fill-sky-soft/70 fill-transparent" rx={4} />
                <text x={left - 14} y={y(i)} textAnchor="end" dominantBaseline="central" className={a.proven ? 'fill-ink text-[13px] font-extrabold' : 'fill-ink-2 text-[12px]'}>
                  {name(a)}
                </text>
                <line x1={x(clamp(a.low))} x2={x(clamp(a.high))} y1={y(i)} y2={y(i)} className={a.proven ? 'stroke-echo' : 'stroke-ink-3/60'} strokeWidth={a.proven ? 4 : 2} strokeLinecap="round" />
                <circle cx={x(clamp(a.gain))} cy={y(i)} r={a.proven ? 6 : 4} strokeWidth={1.5} className={`stroke-cloud ${a.proven ? 'fill-echo' : 'fill-ink-3'}`} />
              </g>
            ))}
          </>
        )
      }}
    </Chart>
  )
}
