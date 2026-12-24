interface Props<T extends string> {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  /** Sits on the sky instead of on paper. */
  onSky?: boolean
  size?: 'normal' | 'big'
}

/** A row of choices of which exactly one is on. */
export function Segmented<T extends string>({ label, value, options, onChange, onSky = false, size = 'normal' }: Props<T>) {
  return (
    <div role="radiogroup" aria-label={label} className={`inline-flex rounded-full p-1 ${onSky ? 'bg-sky-pale' : 'bg-sky-soft'}`}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={`rounded-full whitespace-nowrap transition-colors duration-200 ${size === 'big' ? 'px-5 py-2.5 text-[17px]' : 'px-3.5 py-1.5 text-sm'} ${
            o.value === value ? 'bg-ink text-cloud font-semibold' : 'text-ink hover:bg-cloud/50 font-medium'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}
