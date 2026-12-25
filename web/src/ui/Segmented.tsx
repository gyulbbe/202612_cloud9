import type { KeyboardEvent } from 'react'
import { useLanguage } from '../language/Languages'

interface Props<T extends string> {
  label: string
  value: T
  options: { value: T; label: string; /** How much there is behind it. */ count?: number }[]
  onChange: (value: T) => void
  /** Sits on the sky instead of on paper. */
  onSky?: boolean
  size?: keyof typeof SIZES
}

const SIZES = {
  small: 'px-2 py-1.5 text-sm sm:px-3',
  normal: 'px-3.5 py-1.5 text-sm',
  big: 'px-5 py-2.5 text-[17px]',
}

/** A row of choices of which exactly one is on. Works like any other radio group: Tab to reach it, arrow keys to change it. */
export function Segmented<T extends string>({ label, value, options, onChange, onSky = false, size = 'normal' }: Props<T>) {
  const t = useLanguage()
  const step = (e: KeyboardEvent<HTMLDivElement>) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
    if (!by) return
    e.preventDefault()
    // The arrow keys also walk through the rounds; not from in here.
    e.stopPropagation()
    const next = (options.findIndex((o) => o.value === value) + by + options.length) % options.length
    onChange(options[next]!.value)
    e.currentTarget.querySelectorAll<HTMLElement>('[role=radio]')[next]?.focus()
  }

  return (
    <div role="radiogroup" aria-label={label} onKeyDown={step} className={`inline-flex flex-wrap rounded-[22px] p-1 ${onSky ? 'bg-sky-pale' : 'bg-sky-soft'}`}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          tabIndex={o.value === value ? 0 : -1}
          onClick={() => onChange(o.value)}
          className={`rounded-full whitespace-nowrap transition-colors duration-200 ${SIZES[size]} ${
            o.value === value ? 'bg-ink text-cloud font-semibold' : 'text-ink hover:bg-cloud/50 font-medium'
          }`}
        >
          {o.label}
          {!!o.count && (
            <span className="ml-1.5 text-[0.88em] font-semibold tabular-nums opacity-75">
              {o.count}
              <span className="sr-only">{t.header.counted(o.count)}</span>
            </span>
          )}
        </button>
      ))}
    </div>
  )
}
