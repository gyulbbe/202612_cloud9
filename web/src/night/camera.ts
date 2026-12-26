import type { Spot } from '../rehearsal'

/** A part of the screen, in pixels. */
export interface Frame {
  left: number
  top: number
  width: number
  height: number
}

/** What to look at: a point of the map in the middle of the frame, at so many pixels per centimeter. */
export interface Shot extends Spot {
  scale: number
}

/** Left, top, width and height on the map. */
export type Box = readonly [number, number, number, number]

/** Shows all of a box. */
export function fit([x, y, w, h]: Box, frame: Frame): Shot {
  return { x: x + w / 2, y: y + h / 2, scale: Math.max(1e-4, Math.min(frame.width / w, frame.height / h)) }
}

/** The smallest box around some points, with [margin] centimeters on every side. */
export function around(points: Spot[], margin: number): Box {
  const [xs, ys] = [points.map((p) => p.x), points.map((p) => p.y)]
  const [left, top] = [Math.min(...xs) - margin, Math.min(...ys) - margin]
  return [left, top, Math.max(...xs) + margin - left, Math.max(...ys) + margin - top]
}

/** [box], made larger until all of these points are in it, with [margin] centimeters around them. */
export function reaching([x, y, w, h]: Box, points: Spot[], margin: number): Box {
  const [left, top] = [Math.min(x, ...points.map((p) => p.x - margin)), Math.min(y, ...points.map((p) => p.y - margin))]
  return [left, top, Math.max(x + w, ...points.map((p) => p.x + margin)) - left, Math.max(y + h, ...points.map((p) => p.y + margin)) - top]
}

/** So many meters of map across the shorter side of the frame. */
export const close = (at: Spot, meters: number, frame: Frame): Shot => ({ x: at.x, y: at.y, scale: Math.min(frame.width, frame.height) / (meters * 100) })

/**
 * Follows what it is shown without ever jumping.
 *
 * The middle of the frame moves as well, because the page makes room for the map when somebody starts to play.
 */
export class Camera {
  shot: Shot
  private middle: [number, number]

  constructor(shot: Shot, frame: Frame) {
    this.shot = { ...shot }
    this.middle = middleOf(frame)
  }

  /** Moves on to another shot. The higher the quickness, the sooner it is there. Infinity jumps. */
  follow(shot: Shot, frame: Frame, seconds: number, quickness: number) {
    // The first picture comes before any time has passed, and zero times infinity is no number.
    const k = quickness === Infinity ? 1 : 1 - Math.exp(-seconds * quickness)
    const [x, y] = middleOf(frame)
    const s = this.shot
    this.shot = { x: s.x + (shot.x - s.x) * k, y: s.y + (shot.y - s.y) * k, scale: s.scale * (shot.scale / s.scale) ** k }
    this.middle = [this.middle[0] + (x - this.middle[0]) * k, this.middle[1] + (y - this.middle[1]) * k]
  }

  toScreen = ({ x, y }: Spot): [number, number] => [this.middle[0] + (x - this.shot.x) * this.shot.scale, this.middle[1] + (y - this.shot.y) * this.shot.scale]

  toMap = (left: number, top: number): Spot => ({ x: this.shot.x + (left - this.middle[0]) / this.shot.scale, y: this.shot.y + (top - this.middle[1]) / this.shot.scale })
}

const middleOf = (f: Frame): [number, number] => [f.left + f.width / 2, f.top + f.height / 2]
