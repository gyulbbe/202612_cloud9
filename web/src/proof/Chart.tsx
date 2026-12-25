import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useLanguage } from '../language/Languages'

export interface Tip {
  x: number
  y: number
  body: ReactNode
}

export interface Table {
  head: string[]
  rows: (string | number)[][]
}

interface Props {
  label: string
  height: number | ((width: number) => number)
  /** The same numbers for people who would rather read them. */
  table: Table
  children: (width: number, height: number, tip: (t?: Tip) => void) => ReactNode
}

/** A frame that measures itself, shows one tooltip at a time and keeps the numbers one click away. */
export function Chart({ label, height, table, children }: Props) {
  const t = useLanguage()
  const ref = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(0)
  const [tip, setTip] = useState<Tip>()

  useLayoutEffect(() => {
    const el = ref.current!
    const measure = () => setWidth(el.clientWidth)
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  const h = typeof height === 'number' ? height : height(width)
  return (
    <figure className="m-0">
      <div ref={ref} className="relative" onPointerLeave={() => setTip(undefined)}>
        {width > 0 && (
          <svg role="img" aria-label={label} width={width} height={h} className="block overflow-visible text-[13px] tabular-nums">
            {children(width, h, setTip)}
          </svg>
        )}
        {tip && (
          <div
            className="bg-ink text-cloud pointer-events-none absolute z-10 w-max max-w-64 rounded-lg px-3 py-2 text-[13px] leading-snug"
            style={{ left: Math.min(Math.max(tip.x, 90), width - 90), top: tip.y, transform: `translate(-50%, ${tip.y < 80 ? '14px' : 'calc(-100% - 12px)'})` }}
          >
            {tip.body}
          </div>
        )}
      </div>
      <details className="mt-3 text-sm">
        <summary className="text-ink-2 cursor-pointer font-semibold">{t.proof.numbers}</summary>
        <div className="mt-2 max-h-96 overflow-auto">
          <table className="w-full">
            <thead>
              <tr className="text-ink-2 text-left text-[13px]">
                {table.head.map((h, i) => (
                  <th key={h} className={`bg-cloud sticky top-0 py-1.5 pr-4 font-medium ${i ? 'text-right' : ''}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i} className="border-line border-t">
                  {r.map((v, j) => (
                    <td key={j} className={`py-1.5 pr-4 ${j ? 'text-right tabular-nums' : ''}`}>
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  )
}

export function Legend({ items }: { items: { name: string; swatch: string }[] }) {
  return (
    <ul className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm">
      {items.map((i) => (
        <li key={i.name} className="flex items-center gap-2">
          <span aria-hidden className={`size-3 rounded-[3px] ${i.swatch}`} />
          {i.name}
        </li>
      ))}
    </ul>
  )
}

/** Maps a value range onto pixels. */
export const scale = (d0: number, d1: number, r0: number, r1: number) => (v: number) => r0 + ((v - d0) / (d1 - d0)) * (r1 - r0)
