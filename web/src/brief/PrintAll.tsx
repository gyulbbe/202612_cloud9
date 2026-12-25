import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import type { MapBrief, Side } from '../data/types'
import type { View } from '../data/view'

interface Props {
  view: View
  sheets: { map: MapBrief; side: Side }[]
  renderCopy: (view: View, onReady: () => void) => ReactNode
  children: (controls: { printing: boolean; onPrintAll: () => void }) => ReactNode
}

export function PrintAll({ view, sheets, renderCopy, children }: Props) {
  const [printing, setPrinting] = useState(false)
  const [ready, setReady] = useState<Set<string>>(() => new Set())
  const started = useRef(false)
  const copyReady = useCallback((key: string) => {
    setReady((copies) => (copies.has(key) ? copies : new Set(copies).add(key)))
  }, [])
  const start = useCallback(() => {
    started.current = false
    setReady(new Set())
    setPrinting(true)
  }, [])

  useEffect(() => {
    if (!printing) return
    const finish = () => {
      started.current = false
      setPrinting(false)
      setReady(new Set())
    }
    window.addEventListener('afterprint', finish)
    return () => window.removeEventListener('afterprint', finish)
  }, [printing])
  useEffect(() => {
    if (!printing || ready.size < sheets.length || started.current) return
    started.current = true
    const timer = window.setTimeout(() => window.print(), 0)
    return () => {
      window.clearTimeout(timer)
      started.current = false
    }
  }, [printing, ready, sheets.length])

  return (
    <>
      {children({ printing, onPrintAll: start })}
      {printing && (
        <div aria-hidden="true" inert className="fixed top-0 -left-[200vw] w-screen print:static print:w-full">
          {sheets.map(({ map, side }) => {
            const key = `${map.map}/${side}`
            const copyView = { ...view, map: map.map, side, mode: 'again' as const, round: 0 }
            return (
              <div key={key} className="h-screen w-screen shrink-0 print:h-auto print:w-full print:break-after-page last:print:break-after-auto">
                {renderCopy(copyView, () => copyReady(key))}
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}