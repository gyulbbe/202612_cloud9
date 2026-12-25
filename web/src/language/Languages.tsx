import { createContext, use, useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { choose, firstLanguage, LANGUAGES } from './choose'
import { en, type Language } from './en'

export const Spoken = createContext<{ t: Language; speak: (language: Language) => void }>({ t: en, speak: () => {} })

/** The words of the language on screen. */
export const useLanguage = () => use(Spoken).t

/** Asked as soon as the script runs, so that the answer arrives together with the data. */
const first = firstLanguage()

export function Languages({ children }: { children: ReactNode }) {
  const [t, setLanguage] = useState(use(first))
  useLayoutEffect(() => {
    document.documentElement.lang = t.code
    document.title = t.page.title
  }, [t])
  const speak = useCallback((language: Language) => {
    choose(language)
    setLanguage(language)
  }, [])
  return <Spoken value={useMemo(() => ({ t, speak }), [t, speak])}>{children}</Spoken>
}

/** The other languages, each by the name that its speakers call it. */
export function LanguageSwitch() {
  const { t, speak } = use(Spoken)
  return LANGUAGES.filter((l) => l !== t).map((l, i) => (
    // Whoever switches with the keyboard keeps the focus, because the button stays and only its language changes.
    <button key={i} type="button" lang={l.code} data-language={l.code} onClick={() => speak(l)} className="whitespace-nowrap hover:underline">
      {l.name}
    </button>
  ))
}
