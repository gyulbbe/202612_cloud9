/*
 * A QR code for an address, as in ISO/IEC 18004, for up to 425 bytes. The short ones repair more scratches (level M), so
 * that a phone can read them from a screen across the table. The long ones, for rounds that somebody wrote, repair less
 * (level L) and stay as large as they have to be.
 */

/** Version, level, error correction bytes per block, blocks, and data bytes per block. Only versions whose blocks are all of one size. */
const KINDS = [
  [1, 'M', 10, 1, 16],
  [2, 'M', 16, 1, 28],
  [3, 'M', 26, 1, 44],
  [4, 'M', 18, 2, 32],
  [5, 'M', 24, 2, 43],
  [6, 'M', 16, 4, 27],
  [7, 'L', 20, 2, 78],
  [8, 'L', 24, 2, 97],
  [9, 'L', 30, 2, 116],
  [11, 'L', 20, 4, 81],
  [13, 'L', 26, 4, 107],
] as const
type Kind = (typeof KINDS)[number]

/** Bits that say how long the text is. */
const lengthBits = (version: number) => (version < 10 ? 8 : 16)
/** Four bits say what follows. */
const room = ([version, , , blocks, size]: Kind) => Math.floor((blocks * size * 8 - 4 - lengthBits(version)) / 8)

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
    divisor.forEach((d, k) => (next[k + 1] = next[k + 1]! ^ times(d, EXP[i]!)))
    divisor = next
  }
  const rest = [...data, ...Array<number>(count).fill(0)]
  for (let i = 0; i < data.length; i++) {
    const lead = rest[i]!
    if (lead) divisor.forEach((d, k) => (rest[i + k] = rest[i + k]! ^ times(d, lead)))
  }
  return rest.slice(data.length)
}

/** What is left of [value] when it is divided by [divisor], as polynomials of single bits. */
function rest(value: number, divisor: number): number {
  const top = 31 - Math.clz32(divisor)
  for (let i = 31 - Math.clz32(value); i >= top; i--) if ((value >> i) & 1) value ^= divisor << (i - top)
  return value
}

/** The text as bits in the order in which they go on the code: the blocks take turns, first with data and then with corrections. */
function bitsOf(text: Uint8Array, [version, , each, blocks, size]: Kind): number[] {
  const bits: number[] = []
  const put = (value: number, length: number) => {
    for (let i = length - 1; i >= 0; i--) bits.push((value >> i) & 1)
  }
  put(4, 4)
  put(text.length, lengthBits(version))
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
  const kind = KINDS.find((k) => bytes.length <= room(k))
  if (!kind) return undefined
  const [version, level] = kind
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
  const [middle, last] = [(size - 1) / 2, size - 7]
  const lines = version < 7 ? [last] : [6, middle, last]
  /** Three corners have a large target, and no room for a small one. */
  const isTaken = (x: number, y: number) => (x === 6 && y !== middle) || (y === 6 && x !== middle)
  if (version > 1) for (const x of lines) for (const y of lines) if (!isTaken(x, y)) target(x, y, 2)
  for (const [x, y] of [[3, 3], [size - 4, 3], [3, size - 4]] as const) target(x, y, 4)
  if (version >= 7) {
    const code = (version << 12) | rest(version << 12, 0x1f25)
    for (let i = 0; i < 18; i++) {
      const [far, near] = [size - 11 + (i % 3), Math.floor(i / 3)]
      set(far, near, Boolean((code >> i) & 1))
      set(near, far, Boolean((code >> i) & 1))
    }
  }
  const format = (mask: number) => {
    const words = ((level === 'L' ? 1 : 0) << 3) | mask
    // The pattern at the end makes sure that not everything is light.
    const code = ((words << 10) | rest(words << 10, 0x537)) ^ 0x5412
    for (let i = 0; i < 15; i++) {
      const dark = Boolean((code >> i) & 1)
      set(i < 8 ? size - 1 - i : i === 8 ? 7 : 14 - i, 8, dark)
      set(8, i < 6 ? i : i < 8 ? i + 1 : size - 15 + i, dark)
    }
    set(8, size - 8, true)
  }
  format(0)

  const bits = bitsOf(bytes, kind)
  const free = grid.map((row) => row.map((square) => square === undefined))
  let next = 0
  for (let right = size - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right--
    for (let i = 0; i < size; i++) {
      const y = up ? size - 1 - i : i
      for (const x of [right, right - 1]) if (free[y]![x]) set(x, y, bits[next++] === 1)
    }
  }

  // Eight ways to turn over some of the squares. Whichever looks least like something else is the easiest to read.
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
