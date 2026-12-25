import type { ReactNode } from 'react'
import { useLanguage } from '../language/Languages'
import type { Layer } from './film'

/** How to read the forecast on the map. */
export function Key({ numbers, plants, aims }: { numbers: boolean; plants: boolean; aims: boolean }) {
  const t = useLanguage().stage.key
  return (
    <Corner>
      {numbers && (
        <Mark text={t.full}>
          <circle r={7} className="fill-echo-deep" />
        </Mark>
      )}
      {aims && (
        <Mark text={t.aim}>
          <path d="M-6 -6 5 0 -6 6z" className="fill-echo" />
        </Mark>
      )}
      {plants && (
        <Mark text={t.plant}>
          <rect x={-6} y={-6} width={12} height={12} rx={2} transform="rotate(45)" className="fill-cloud stroke-ink" strokeWidth={2} />
        </Mark>
      )}
      {/* The longest line goes last, where most maps leave the corner free. */}
      {numbers && (
        <Mark text={t.rings}>
          <circle r={5.5} className="fill-echo-deep" />
          <circle r={9} className="stroke-echo fill-none" strokeWidth={1.4} />
          <circle r={12.5} className="stroke-echo fill-none" strokeWidth={1.4} />
        </Mark>
      )}
    </Corner>
  )
}

/** How to read the film. */
export function FilmKey({ layer }: { layer: Layer }) {
  const t = useLanguage().stage.key
  if (layer === 'operator') {
    return (
      <Corner>
        <Mark text={t.heat}>
          <rect x={-12} y={-6} width={24} height={12} rx={3} className="fill-cloud" />
          <rect x={-4} y={-6} width={8} height={12} className="fill-league" />
          <path d="M4 -6h5a3 3 0 0 1 3 3v6a3 3 0 0 1 -3 3h-5z" className="fill-ink" />
        </Mark>
      </Corner>
    )
  }
  return (
    <Corner>
      <Mark text={layer === 'kills' ? t.kill : t.use}>
        <circle r={3} className="fill-ink/70" />
      </Mark>
      <Mark text={layer === 'kills' ? t.kills : t.uses}>
        <circle r={5.5} className="fill-ink/70" />
      </Mark>
    </Corner>
  )
}

/** In the corner of the screen, and in one line below the map on paper. */
function Corner({ children }: { children: ReactNode }) {
  return (
    <ul className="pointer-events-none absolute bottom-1 left-3 hidden space-y-1 text-[13px] lg:left-6 lg:block print:top-full print:bottom-auto print:left-0 print:flex print:gap-4 print:space-y-0 print:pt-2 print:text-[10px]">
      {children}
    </ul>
  )
}

function Mark({ text, children }: { text: string; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2 print:gap-1">
      <svg viewBox="-14 -14 28 28" className="size-6 print:size-4" aria-hidden>
        {children}
      </svg>
      {text}
    </li>
  )
}
