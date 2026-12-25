import type { ReactNode } from 'react'
import { LanguageSwitch, useLanguage } from '../language/Languages'
import { useLive } from './live'

/** What all pages in the dark look alike in. */

export const BIG = 'bg-you text-night focus-visible:outline-cloud inline-block rounded-full px-7 py-3.5 text-lg font-extrabold hover:brightness-110'
export const SMALL = 'focus-visible:outline-cloud hover:text-you font-semibold underline underline-offset-4'

/** A finger or a mouse. */
export const isTouch = () => window.matchMedia('(pointer: coarse)').matches

interface Header {
  /** Whoever is home already has to start anew. */
  onHome?: () => void
  className?: string
  children?: ReactNode
}

export function Header({ onHome, className = '', children }: Header) {
  return (
    <header className={`flex items-center gap-5 px-5 py-4 text-sm font-semibold md:px-8 md:py-6 ${className}`}>
      <a href="#/" onClick={onHome} aria-label={useLanguage().page.home} className="focus-visible:outline-cloud text-[22px] leading-none font-black tracking-tight font-stretch-expanded">
        Déjà Vu
      </a>
      <span className="grow" />
      {children}
      <LanguageSwitch />
    </header>
  )
}

/** What the voice is telling them, large enough to read at a glance. */
export function Spoken({ words, className }: { words: string; className: string }) {
  const isNow = words === useLanguage().order.count.now
  // They have less than a second for a number. If it had to fade in, they could read it when it is over.
  const fades = !isNow && !/^\d$/.test(words)
  return (
    <h1 key={words} aria-live="assertive" className={`${fades ? 'animate-rise' : ''} ${isNow ? 'text-you' : ''} font-black tracking-tight font-stretch-expanded ${className}`}>
      {words}
    </h1>
  )
}

/** Burns down until something has to be done. [left] goes from 1 to 0. */
export function Fuse({ left, className }: { left: () => number; className: string }) {
  const percent = useLive(() => Math.round(1000 * Math.min(1, Math.max(0, left()))) / 10)
  return (
    <div className={className} aria-hidden>
      <div className="bg-you h-full rounded-full in-[.text-center]:mx-auto" style={{ width: `${percent}%` }} />
    </div>
  )
}
