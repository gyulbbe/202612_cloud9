/** How to read the marks on the map. */
export function Key({ plants, aims }: { plants: boolean; aims: boolean }) {
  return (
    <ul className="pointer-events-none absolute bottom-1 left-3 hidden space-y-1 text-[13px] lg:left-6 lg:block print:hidden">
      <li className="flex items-center gap-2">
        <svg viewBox="-14 -14 28 28" className="size-6" aria-hidden>
          <circle r={5} className="fill-cloud stroke-echo" strokeWidth={2} />
          <circle r={9} className="stroke-echo fill-none" strokeWidth={1.4} />
          <circle r={12.5} className="stroke-echo fill-none" strokeWidth={1.4} />
        </svg>
        one ring per match with it
      </li>
      <li className="flex items-center gap-2">
        <svg viewBox="-14 -14 28 28" className="size-6" aria-hidden>
          <circle r={7} className="fill-echo" />
        </svg>
        likelier than not
      </li>
      {aims && (
        <li className="flex items-center gap-2">
          <svg viewBox="-14 -14 28 28" className="size-6" aria-hidden>
            <path d="M-6 -6 5 0 -6 6z" className="fill-echo" />
          </svg>
          where they aim it
        </li>
      )}
      {plants && (
        <li className="flex items-center gap-2">
          <svg viewBox="-14 -14 28 28" className="size-6" aria-hidden>
            <rect x={-6} y={-6} width={12} height={12} rx={2} transform="rotate(45)" className="fill-cloud stroke-ink" strokeWidth={2} />
          </svg>
          usual plant
        </li>
      )}
    </ul>
  )
}
