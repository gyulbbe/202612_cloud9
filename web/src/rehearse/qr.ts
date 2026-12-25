/*
 * A QR code for an address, as in ISO/IEC 18004: bytes only, error correction level M, and no larger than version 6.
 * That is enough for 106 letters, and small enough for a phone to read from a screen across the table.
 */

/** For each version from 1: error correction bytes per block, blocks, and data bytes per block. */
const VERSIONS = [
  [10, 1, 16],
  [16, 1, 28],
  [26, 1, 44],
  [18, 2, 32],
  [24, 2, 43],
  [16, 4, 27],
] as const

/** Powers of 2 in the field of 256 elements that the error correction counts in, and how to get back. */
const EXP = new Uint8Array(255)
const LOG = new Uint8Array(256)
for (let i = 0, x = 1; i < 255; i++) {
  EXP[i] = x
  LOG[x] = i
  x = (x << 1) ^ (x & 128 ? 0x11d : 0)
}
const times = (a: number, b: number) => (a && b ? EXP[(LOG[a]! + LOG[b]!) % 255]! : 0)

/** What is left when the data is divided by a polynomial with [count] known zeros. A reader repairs scratches with it. */
function correction(data: number[], count: number): number[] {
  let divisor = [1]
  for (let i = 0; i < count; i++) {
    const next = [...divisor, 0]
    divisor.forEach((d, k) => (next[k + 1]! ^= times(d, EXP[i]!)))
    divisor = next
  }
  const rest = [...data, ...Array<number>(count).fill(0)]
  for (let i = 0; i < data.length; i++) {
    const lead = rest[i]!
    if (lead) divisor.forEach((d, k) => (rest[i + k]! ^= times(d, lead)))
  }
  return rest.slice(data.length)
}

/** The text as bits in the order in which they go on the code: the blocks take turns, first with data and then with corrections. */
function bitsOf(text: Uint8Array, [each, blocks, size]: (typeof VERSIONS)[number]): number[] {
  const bits: number[] = []
  const put = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >> i) & 1)
  }
  put(4, 4)
  put(text.length, 8)
  text.forEach((byte) => put(byte, 8))
  put(0, 4)
  while (bits.length % 8) bits.push(0)
  const data: number[] = []
  for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2))
  for (let i = 0; data.length < blocks * size; i++) data.push(i % 2 ? 0x11 : 0xec)

  const parts = Array.from({ length: blocks }, (_, i) => data.slice(i * size, (i + 1) * size))
  const corrections = parts.map((part) => correction(part, each))
  bits.length = 0
  for (let i = 0; i < size; i++) for (const part of parts) put(part[i]!, 8)
  for (let i = 0; i < each; i++) for (const c of corrections) put(c[i]!, 8)
  return bits
}

const MASKS: ((x: number, y: number) => boolean)[] = [
  (x, y) => (x + y) % 2 === 0,
  (_, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
]

/** Rows of dark (true) and light squares, or nothing when the text is too long. */
export function qr(text: string): boolean[][] | undefined {
  const bytes = new TextEncoder().encode(text)
  // Twelve bits say what follows and how long it is.
  const version = VERSIONS.findIndex(([, blocks, size]) => bytes.length <= blocks * size - 2) + 1
  if (!version) return undefined
  const size = 17 + 4 * version
  const grid = Array.from({ length: size }, () => Array<boolean | undefined>(size).fill(undefined))
  const set = (x: number, y: number, dark: boolean) => {
    if (x >= 0 && y >= 0 && x < size && y < size) grid[y]![x] = dark
  }
  /** Squares inside squares, with a light edge: that is how a phone finds a code. */
  const target = (x: number, y: number, reach: number) => {
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const ring = Math.max(Math.abs(dx), Math.abs(dy))
        set(x + dx, y + dy, reach === 4 ? ring !== 2 && ring !== 4 : ring !== 1)
      }
    }
  }
  for (let i = 0; i < size; i++) {
    set(i, 6, i % 2 === 0)
    set(6, i, i % 2 === 0)
  }
  for (const [x, y] of [[3, 3], [size - 4, 3], [3, size - 4]] as const) target(x, y, 4)
  if (version > 1) target(size - 7, size - 7, 2)
  const format = (mask: number) => {
    let rest = mask << 10
    for (let i = 14; i >= 10; i--) if ((rest >> i) & 1) rest ^= 0x537 << (i - 10)
    // Level M is written as 00, and the pattern at the end makes sure that not everything is light.
    const code = ((mask << 10) | rest) ^ 0x5412
    for (let i = 0; i < 15; i++) {
      const dark = Boolean((code >> i) & 1)
      set(i < 8 ? size - 1 - i : i === 8 ? 7 : 14 - i, 8, dark)
      set(8, i < 6 ? i : i < 8 ? i + 1 : size - 15 + i, dark)
    }
    set(8, size - 8, true)
  }
  format(0)

  const bits = bitsOf(bytes, VERSIONS[version - 1]!)
  const free = grid.map((row) => row.map((square) => square === undefined))
  let next = 0
  for (let right = size - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right--
    for (let i = 0; i < size; i++) {
      const y = up ? size - 1 - i : i
      for (const x of [right, right - 1]) if (free[y]![x]) set(x, y, bits[next++] === 1)
    }
  }

  // Eight ways to turn some of the squares over. The one that looks least like something else can be read best.
  const turned = MASKS.map((mask, i) => {
    format(i)
    return grid.map((row, y) => row.map((dark, x) => Boolean(dark) !== (free[y]![x]! && mask(x, y))))
  })
  return turned.reduce((a, b) => (faults(b) < faults(a) ? b : a))
}

/** How hard a code is to read: long lines, blocks, what looks like a target, and too much of one color. */
function faults(code: boolean[][]): number {
  const size = code.length
  let sum = 0
  for (const lines of [code, code.map((_, x) => code.map((row) => row[x]!))]) {
    for (const line of lines) {
      const text = line.map(Number).join('')
      for (const run of text.match(/0{5,}|1{5,}/g) ?? []) sum += run.length - 2
      for (let i = 0; i + 11 <= size; i++) if (/^(10111010000|00001011101)/.test(text.slice(i, i + 11))) sum += 40
    }
  }
  for (let y = 1; y < size; y++) {
    for (let x = 1; x < size; x++) {
      const dark = code[y]![x]
      if (dark === code[y]![x - 1] && dark === code[y - 1]![x] && dark === code[y - 1]![x - 1]) sum += 3
    }
  }
  const share = code.flat().filter(Boolean).length / size ** 2
  return sum + Math.floor(Math.abs(share - 0.5) * 20) * 10
}
