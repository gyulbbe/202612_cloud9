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
    const sizes = [14, 15, 26, 27, 42, 43, 62, 63, 84, 85, 106, 107, 154, 155, 192, 193, 230, 231, 321, 322, 425].map((length) => qr('x'.repeat(length))!.length)
    expect(sizes).toEqual([21, 25, 25, 29, 29, 33, 33, 37, 37, 41, 41, 45, 45, 49, 49, 53, 53, 61, 61, 69, 69])
    expect(qr('x'.repeat(426))).toBeUndefined()
  })

  it('says which version it is, twice, once it is large', () => {
    const code = qr('x'.repeat(107))!
    const size = code.length
    const bits = (at: (i: number) => boolean) => Array.from({ length: 18 }, (_, i) => at(17 - i)).map(Number).join('')
    // Version 7, as it is printed in the standard.
    expect(bits((i) => code[Math.floor(i / 3)]![size - 11 + (i % 3)]!)).toBe('000111110010010100')
    expect(bits((i) => code[size - 11 + (i % 3)]![Math.floor(i / 3)]!)).toBe('000111110010010100')
  })
})
