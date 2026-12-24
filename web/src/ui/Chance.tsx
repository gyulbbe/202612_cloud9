import { percent } from '../data/words'

/** A chance next to what everybody else does. The tick is the league average. */
export function ChanceBar({ p, league, quiet = false }: { p: number; league: number; quiet?: boolean }) {
  return (
    <span className="relative block h-2" role="img" aria-label={`${percent(p)}, league average ${percent(league)}`}>
      <span className="bg-sky-soft absolute inset-0 rounded-full" />
      <span
        className={`absolute inset-y-0 left-0 rounded-r-[4px] rounded-l-full transition-[width] duration-500 ease-out ${quiet ? 'bg-ink-3' : 'bg-echo'}`}
        style={{ width: `${Math.max(p * 100, 1)}%` }}
      />
      <span className="bg-ink ring-cloud absolute -inset-y-[3px] w-[3px] rounded-full ring-2" style={{ left: `calc(${league * 100}% - 1px)` }} />
    </span>
  )
}
