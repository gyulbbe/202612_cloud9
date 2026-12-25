import { afterEach, describe, expect, it, vi } from 'vitest'
import { load, NotLoaded } from './load'

const answer = (fetching: () => Promise<Response>) => vi.stubGlobal('fetch', fetching)

describe('a file that does not arrive', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('is named, with what the server said', async () => {
    answer(async () => new Response('', { status: 404 }))
    await expect(load('gone.json')).rejects.toMatchObject({ file: 'gone.json', status: 404 })
  })

  it('is named without a connection too, so that nobody has to read what the browser says about it', async () => {
    answer(() => Promise.reject(new TypeError('Failed to fetch')))
    const error = await load('offline.json').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(NotLoaded)
    expect(error).toMatchObject({ file: 'offline.json', status: undefined })
  })

  it('is named when half of it is missing', async () => {
    answer(async () => new Response('{"half":'))
    await expect(load('half.json')).rejects.toMatchObject({ file: 'half.json', status: undefined })
  })
})
