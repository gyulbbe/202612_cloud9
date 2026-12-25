import { useMemo } from 'react'
import { qr } from './qr'

/** Empty squares on every side. Without them a camera does not find the code. */
const EDGE = 4

/** An address that a phone can read from the screen. */
export function Code({ address, className }: { address: string; className?: string }) {
  const code = useMemo(() => qr(address), [address])
  if (!code) return <span className="block p-3 text-xs break-all">{address}</span>
  const size = code.length + 2 * EDGE
  const dark = code.flatMap((row, y) => row.flatMap((on, x) => (on ? [`M${x + EDGE} ${y + EDGE}h1v1h-1z`] : []))).join('')
  return (
    <svg viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" aria-hidden className={className}>
      <path d={dark} />
    </svg>
  )
}
