import { useLanguage } from '../language/Languages'

interface Props {
  /** 1 = seen, 0 = not seen, - = the question did not come up. */
  rounds: string
  /** Rounds that are still to come. */
  ahead?: number
  size?: 'small' | 'big'
  /** The round on screen. */
  now?: number
}

/** The same squares with the round numbers in them, to find the moment on the VOD. Some rounds can be [marked] as the ones to watch. */
export function NumberedSquares({ rounds, from, marked, title }: { rounds: string; from: number; marked: (round: number) => boolean; title: (round: number) => string }) {
  return (
    <span className="inline-flex flex-wrap gap-0.5">
      {[...rounds].map(
        (c, i) =>
          // Rounds on the other side of the map are left out; the numbers tell.
          c !== '-' && (
            <span
              key={i}
              title={title(i)}
              className={`grid h-[18px] w-[19px] place-items-center rounded-[4px] text-[11px] leading-none font-semibold tabular-nums ${
                c === '1' ? 'bg-echo-deep text-cloud' : 'bg-line text-ink-2'
              } ${marked(i) ? 'outline-ink outline-2 -outline-offset-2' : ''}`}
            >
              {from + i}
            </span>
          ),
      )}
    </span>
  )
}

/** One square per round, so the size of the sample is never hidden behind a percentage. */
export function Squares({ rounds, ahead = 0, size = 'small', now }: Props) {
  const box = size === 'big' ? 'size-[13px] rounded-[3px]' : 'size-[7px] rounded-[2px]'
  const seen = [...rounds].filter((c) => c === '1').length
  const asked = [...rounds].filter((c) => c !== '-').length
  return (
    <span className={`inline-flex flex-wrap ${size === 'big' ? 'gap-[3px]' : 'gap-0.5'}`} role="img" aria-label={useLanguage().seenIn(seen, asked)}>
      {[...rounds].map((c, i) => (
        <span
          key={i}
          className={`${box} ${c === '1' ? 'bg-echo' : c === '-' ? 'bg-line/40' : 'bg-line'} ${now === i ? 'ring-ink ring-2 ring-offset-1' : ''}`}
        />
      ))}
      {Array.from({ length: ahead }, (_, i) => (
        <span key={`a${i}`} className={`${box} border-line border`} />
      ))}
    </span>
  )
}
