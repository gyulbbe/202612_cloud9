import type { MapSheet } from '../data/types'
import { close, fit, type Frame } from '../night/camera'
import { mark, type Names } from '../night/marks'
import type { Look, Scene } from '../night/Night'
import type { Brush } from '../night/paint'
import { RULES } from '../rehearsal'
import type { Asked } from './count'

/** Meters of map around the place, so that one can find it on the map of the game. */
const AROUND = 62

/** Where one order had to be done: whoever stood in the ring stood close enough. */
export class Looking implements Scene {
  constructor(
    private readonly sheet: MapSheet,
    private readonly names: Names,
    private readonly asked?: Asked,
  ) {}

  direct(_: number, frame: Frame): Look {
    return { ...(this.asked ? close(this.asked.order, AROUND, frame) : fit(this.sheet.box, frame)), quickness: 4 }
  }

  paint(brush: Brush) {
    const { asked, names } = this
    brush.clear()
    brush.plan()
    brush.names(names.place, { sites: 0.45, places: asked ? 0.8 : 0 })
    if (!asked) return
    brush.ring(asked.order, RULES.meters, { color: 'you', width: 3 }, 0.2)
    mark(brush, { ...asked.order, what: asked.order.what! }, { color: 'you', label: names.agent(asked.agent) })
  }
}
