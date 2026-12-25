import { useEffect } from 'react'
import { useBrief } from '../data/load'
import type { Index, MapSheet } from '../data/types'
import type { View } from '../data/view'
import { BriefPage } from './BriefPage'
import { sheetsOf } from './model'

interface Props {
  index: Index
  maps: MapSheet[]
  view: View
  onDone: () => void
}

const nowhere = () => {}

/** Every sheet worth handing out, the way it looked the evening before. They lie next to the screen, out of sight, until they are printed. */
export function PrintAll({ index, maps, view, onDone }: Props) {
  const { brief } = useBrief(view)

  useEffect(() => {
    window.addEventListener('afterprint', onDone)
    // By the next frame every map has measured its room.
    const frame = requestAnimationFrame(() => window.print())
    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('afterprint', onDone)
    }
  }, [onDone])

  return (
    <div aria-hidden inert className="fixed top-0 -left-[200vw] w-screen print:static print:w-full">
      {sheetsOf(brief).map(({ map: { map }, side }) => (
        <div key={`${map}/${side}`} className="h-screen print:h-auto print:break-after-page last:print:break-after-auto">
          <BriefPage index={index} maps={maps} view={{ ...view, map, side, mode: 'again', round: 0 }} go={nowhere} onPrintAll={nowhere} paper />
        </div>
      ))}
    </div>
  )
}
