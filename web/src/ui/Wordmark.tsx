import { useLanguage } from '../language/Languages'

/** The name, with its own echo behind it. */
export function Wordmark() {
  return (
    <a
      href="#/"
      aria-label={useLanguage().page.home}
      className="text-[26px] leading-none font-black tracking-tight whitespace-nowrap font-stretch-expanded text-shadow-[4px_3px_0_rgb(255_255_255/0.8)] print:text-shadow-none"
    >
      Déjà Vu
    </a>
  )
}
