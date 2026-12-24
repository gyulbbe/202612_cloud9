interface Props {
  /** 1 = seen, 0 = not seen, - = the question did not come up. */
  rounds: string
  /** Rounds that are still to come. */
  ahead?: number
  size?: 'small' | 'big'
  /** The round on screen. */
  now?: number
}

/** One square per round, so the size of the sample is never hidden behind a percentage. */
export function Squares({ rounds, ahead = 0, size = 'small', now }: Props) {
  const box = size === 'big' ? 'size-[13px] rounded-[3px]' : 'size-[7px] rounded-[2px]'
  const seen = [...rounds].filter((c) => c === '1').length
  const asked = [...rounds].filter((c) => c !== '-').length
  return (
    <span className={`inline-flex flex-wrap ${size === 'big' ? 'gap-[3px]' : 'gap-0.5'}`} role="img" aria-label={`${seen} of ${asked} rounds`}>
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
