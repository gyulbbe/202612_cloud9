/** The name, with its own echo behind it. */
export function Wordmark() {
  return (
    <a href="#/" className="relative text-[26px] whitespace-nowrap leading-none font-black tracking-tight font-stretch-expanded" aria-label="Déjà Vu, start page">
      <span aria-hidden className="text-cloud/80 absolute top-[3px] left-[4px]">
        Déjà Vu
      </span>
      <span className="relative">Déjà Vu</span>
    </a>
  )
}
