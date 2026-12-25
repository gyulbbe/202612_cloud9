import type { AnswerRecord } from '../data/types'
import { points } from '../data/words'
import { useLanguage } from '../language/Languages'
import { Chart, scale } from './Chart'

const AGENTS = ['cypher', 'killjoy', 'vyse', 'chamber', 'deadlock', 'sage', 'viper']

/** The pipeline writes "first 35 s" or "after 35 s". */
function tempoOf({ tempo }: AnswerRecord) {
  const [when, seconds] = tempo.split(' ')
  return { early: when === 'first', seconds: Number(seconds) }
}

/** Every idea we tested for punishing a setup, with the range the truth is likely to be in. */
export function Answers({ answers }: { answers: AnswerRecord[] }) {
  const { number, proof } = useLanguage()
  const t = proof.answers
  const name = (a: AnswerRecord) => (AGENTS.includes(a.subject) ? t.setup : t.ability)(a.subject, tempoOf(a))
  const rows = answers.toSorted((a, b) => a.gain - b.gain)
  const row = 17
  return (
    <Chart
      label={t.label(rows.length, rows.filter((a) => a.proven).length)}
      height={rows.length * row + 62}
      table={{
        head: t.head,
        rows: rows.map((a) => [name(a), points(a.gain), t.range(a.low, a.high), number(a.intoRounds), number(a.awayRounds)]),
      }}
    >
      {(w, h, tip) => {
        const left = Math.min(220, Math.max(188, w * 0.4))
        const x = scale(-0.24, 0.24, left, w - 10)
        const y = (i: number) => 34 + i * row
        const clamp = (v: number) => Math.min(0.24, Math.max(-0.24, v))
        return (
          <>
            {[-0.2, -0.1, 0.1, 0.2].map((gain) => (
              <line key={gain} x1={x(gain)} x2={x(gain)} y1={20} y2={h - 26} className="stroke-line" />
            ))}
            <line x1={x(0)} x2={x(0)} y1={20} y2={h - 26} className="stroke-ink" strokeWidth={1.5} />
            {[-0.2, -0.1, 0, 0.1, 0.2].map((gain) => (
              <text key={gain} x={x(gain)} y={h - 8} textAnchor="middle" className="fill-ink-2">
                {points(gain)}
              </text>
            ))}
            <text x={x(0) - 8} y={10} textAnchor="end" className="fill-ink font-semibold">
              {t.costs}
            </text>
            <text x={x(0) + 8} y={10} className="fill-ink font-semibold">
              {t.wins}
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
                        {t.tip(a, a.intoRounds + a.awayRounds)}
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
