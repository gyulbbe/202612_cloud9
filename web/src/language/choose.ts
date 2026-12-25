import { en, type Language } from './en'
import { ko } from './ko'

export const LANGUAGES: Language[] = [en, ko]

/** Where people read something other than English, by the country of their IP address. */
const BY_COUNTRY: Record<string, Language> = { KR: ko }

const CHOICE = 'dejavu/language'
const COUNTRY = 'dejavu/country'
/** For this many milliseconds nobody minds a blue screen. */
const PATIENCE = 1500

/** What a visitor chose by hand stays. Without a choice the country decides, and the browser where nobody knows the country. */
export async function firstLanguage(): Promise<Language> {
  const chosen = recall('localStorage', CHOICE)
  const known = LANGUAGES.find((l) => l.code === chosen)
  if (known) return known
  const country = recall('sessionStorage', COUNTRY) ?? (await countryOfVisitor())
  return country ? (BY_COUNTRY[country] ?? en) : ofBrowser()
}

export const choose = (language: Language) => remember('localStorage', CHOICE, language.code)

/**
 * The files of this site come from a plain web server that tells nobody the visitor's address, so we ask a service that
 * sees it. It says that it keeps no log. The answer is good until the tab closes.
 */
async function countryOfVisitor(): Promise<string | undefined> {
  try {
    const answer = await fetch('https://api.country.is/', { credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(PATIENCE) })
    const { country } = (await answer.json()) as { country?: string }
    if (country) remember('sessionStorage', COUNTRY, country)
    return country
  } catch {
    return undefined
  }
}

function ofBrowser(): Language {
  const wanted = navigator.languages.map((tag) => tag.split('-')[0])
  return wanted.map((code) => LANGUAGES.find((l) => l.code === code)).find(Boolean) ?? en
}

type Store = 'localStorage' | 'sessionStorage'

// Private windows may refuse to store anything. Then every visit starts anew.
function recall(store: Store, key: string): string | null {
  try {
    return window[store].getItem(key)
  } catch {
    return null
  }
}

function remember(store: Store, key: string, value: string) {
  try {
    window[store].setItem(key, value)
  } catch {
    // See above.
  }
}
