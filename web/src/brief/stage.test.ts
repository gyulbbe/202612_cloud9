import { describe, expect, it } from 'vitest'
import { spread } from './stage'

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
