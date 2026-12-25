import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { choose, firstLanguage } from './choose'
import { en } from './en'
import { ko } from './ko'

const store = () => {
  const kept = new Map<string, string>()
  return { getItem: (key: string) => kept.get(key) ?? null, setItem: (key: string, value: string) => void kept.set(key, value) }
}

/** A visitor whose address is from this country, and whose browser asks for these languages. */
function visit(answer: () => Response, ...languages: string[]) {
  const lookup = vi.fn(async () => answer())
  vi.stubGlobal('fetch', lookup)
  vi.stubGlobal('navigator', { languages })
  return lookup
}
const from = (country: string) => () => Response.json({ ip: '192.0.2.1', country })
const blocked = () => {
  throw new TypeError('Failed to fetch')
}

beforeEach(() => void vi.stubGlobal('window', { localStorage: store(), sessionStorage: store() }))
afterEach(() => void vi.unstubAllGlobals())

describe('the first language', () => {
  it('is Korean for an address in Korea, whatever the browser asks for', async () => {
    visit(from('KR'), 'en-US', 'en')
    expect(await firstLanguage()).toBe(ko)
  })

  it('is English for every other address, whatever the browser asks for', async () => {
    visit(from('US'), 'ko-KR', 'ko')
    expect(await firstLanguage()).toBe(en)
  })

  it('is what the browser asks for where nobody knows the country', async () => {
    visit(blocked, 'fr-FR', 'ko-KR', 'en')
    expect(await firstLanguage()).toBe(ko)
    visit(() => Response.json({ error: { code: 429, message: 'Too many requests' } }, { status: 429 }), 'ko')
    expect(await firstLanguage()).toBe(ko)
    visit(() => new Response('Sorry'), 'fr-FR')
    expect(await firstLanguage()).toBe(en)
  })

  it('is what the visitor chose before, and then nobody hears of the address', async () => {
    const lookup = visit(from('KR'), 'ko')
    choose(en)
    expect(await firstLanguage()).toBe(en)
    expect(lookup).not.toHaveBeenCalled()
  })

  it('asks for the country once per tab', async () => {
    const lookup = visit(from('KR'))
    await firstLanguage()
    expect(await firstLanguage()).toBe(ko)
    expect(lookup).toHaveBeenCalledOnce()
  })

  it('does without storage, which private windows may refuse', async () => {
    vi.stubGlobal('window', {
      get localStorage() {
        throw new DOMException('denied')
      },
      get sessionStorage() {
        throw new DOMException('denied')
      },
    })
    visit(from('KR'))
    choose(en)
    expect(await firstLanguage()).toBe(ko)
  })
})
