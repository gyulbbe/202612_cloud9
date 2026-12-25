import { describe, expect, it } from 'vitest'
import { qr } from './qr'

/** The reader of OpenCV says that this is "Déjà Vu". */
const KNOWN = `
#######.......#######
#.....#..#.#..#.....#
#.###.#.#.#...#.###.#
#.###.#.#..#..#.###.#
#.###.#.#...#.#.###.#
#.....#.#.##..#.....#
#######.#.#.#.#######
........#............
#.#####...##..#####..
...#......####....#..
.##.#.##..#.#.#..#.##
#...#..###.###.#.....
...####.#.#.####...#.
........#.#.##.##....
#######...##.#.#.###.
#.....#.###....#.###.
#.###.#.#..#...#....#
#.###.#.#..######....
#.###.#.#...#.###....
#.....#...#####.##...
#######.###.#..#..##.
`

describe('a QR code', () => {
  it('is the one that a reader understands', () => {
    expect(qr('Déjà Vu')!.map((row) => row.map((dark) => (dark ? '#' : '.')).join(''))).toEqual(KNOWN.trim().split('\n'))
  })

  it('grows with the address, and gives up on one that is too long', () => {
    const sizes = [14, 15, 26, 27, 42, 43, 62, 63, 84, 85, 106].map((length) => qr('x'.repeat(length))!.length)
    expect(sizes).toEqual([21, 25, 25, 29, 29, 33, 33, 37, 37, 41, 41])
    expect(qr('x'.repeat(107))).toBeUndefined()
  })

  it('has room for a seat in the longest rehearsal', () => {
    expect(qr('https://gyulbbe.github.io/202612_cloud9/#/seat/2972883-52324-haven-defense/killjoy')).toBeDefined()
  })
})
