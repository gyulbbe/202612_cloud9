import { describe, expect, it } from 'vitest'
import { legible, spread, tagSide } from './stage'

describe('marks on the map', () => {
  const at = (key: string, x: number, y: number) => ({ key, x, y, r: 10 })

  it('stay where they are when there is room', () => {
    expect(spread([at('a', 0, 0), at('b', 50, 0)]).map((g) => [g.x, g.y])).toEqual([
      [0, 0],
      [50, 0],
    ])
  })

  it('move apart until nothing is covered, and remember where they belong', () => {
    const out = spread([at('a', 0, 0), at('b', 4, 0), at('c', 0, 0)])
    for (const a of out) for (const b of out) if (a.key < b.key) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(22)
    expect(out.map((g) => [g.fromX, g.fromY])).toEqual([
      [0, 0],
      [4, 0],
      [0, 0],
    ])
  })
})

describe('the tag with the cost of a site', () => {
  const site = { x: 100, y: 100 }

  it('hangs below the letter', () => {
    expect(tagSide(site, [{ x: 100, y: 60 }], 1, 92)).toBe(1)
  })

  it('goes above it when a mark is in the way, unless one is there as well', () => {
    expect(tagSide(site, [{ x: 90, y: 125 }], 1, 92)).toBe(-1)
    expect(tagSide(site, [{ x: 90, y: 125 }, { x: 100, y: 60 }], 1, 92)).toBe(1)
    // Korean needs more words for it, so a mark that an English tag clears is in its way.
    expect(tagSide(site, [{ x: 170, y: 138 }], 1, 92)).toBe(1)
    expect(tagSide(site, [{ x: 170, y: 138 }], 1, 120)).toBe(-1)
  })
})

describe('callouts', () => {
  const at = (label: string, x: number, y: number) => ({ label, x, y })

  it('all stay when there is room', () => {
    const callouts = [at('Mid Courtyard', 0, 0), at('Mid Window', 0, 14), at('A Lobby', 100, 0)]
    expect(legible(callouts, [])).toEqual(callouts)
  })

  it('give way to the letter of a site and to the callouts before them', () => {
    const callouts = [at('Mid Courtyard', 0, 0), at('Mid Window', 40, 4), at('B Back', 200, 5)]
    expect(legible(callouts, [{ x: 210, y: 0, w: 44, h: 36 }])).toEqual([callouts[0]])
  })
})
