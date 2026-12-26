import type { Path, Seat } from '../data/types'
import { standInFor, type Spot } from '../rehearsal'

/** Somebody on the map who is not steered by anybody. */
export interface Extra {
  agent: string
  player: string
  whereAt: (second: number) => Spot
}

/** A way as it is in the files: x and y of every corner, one after the other. */
export const corners = (way: number[]): Spot[] => Array.from({ length: way.length / 2 }, (_, i) => ({ x: way[2 * i]!, y: way[2 * i + 1]! }))

/** So many places a second are in the files. In between, everybody walks straight. */
const STEPS = 2

/** A player as they really moved. */
export function filmed({ agent, player, xy }: Path): Extra {
  const last = xy.length / 2 - 1
  return {
    agent,
    player,
    whereAt: (second) => {
      const s = Math.min(Math.max(second * STEPS, 0), last)
      const i = Math.min(Math.floor(s), last - 1)
      const part = s - i
      const at = (k: number) => xy[2 * i + k]! + (xy[2 * i + 2 + k]! - xy[2 * i + k]!) * part
      return { x: at(0), y: at(1) }
    },
  }
}

/** Somebody who does what the voice in their ear says. */
export function told(seat: Seat): Extra {
  const it = standInFor(seat)
  return {
    agent: seat.agent,
    player: seat.player,
    whereAt: (second) => {
      const [x, y] = it.whereAt(Math.max(second, 0))
      return { x: x!, y: y! }
    },
  }
}
