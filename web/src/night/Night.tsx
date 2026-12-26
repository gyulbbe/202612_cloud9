import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import type { MapSheet } from '../data/types'
import type { Spot } from '../rehearsal'
import { Camera, type Frame, type Shot } from './camera'
import { Brush, paletteOf } from './paint'

/** Something that happens on the map. The canvas asks it for every picture what has moved, and then to draw it. */
export interface Scene {
  /** Moves everything on by so many seconds, and says where to look. */
  direct: (seconds: number, frame: Frame) => Look
  paint: (brush: Brush) => void
  /** Somebody points at a place on the map, or holds a finger there. */
  point?: (to: Spot, first: boolean) => void
  /** Somebody has clicked on a place, or touched it without moving their finger. */
  tap?: (to: Spot) => void
}

export interface Look extends Shot {
  /** How fast the camera gets there. 3 takes about a second. */
  quickness?: number
}

/** After a pause, nothing jumps ahead by more than this many seconds. */
const LONGEST = 0.1
/** A held finger points at another place as soon as the map moves below it. So often a second we look. */
const LOOKS = 10

interface Props {
  sheet: MapSheet
  scene: Scene
  /** The part of the page that the words leave to the map. */
  opening: RefObject<HTMLElement | null>
  label: string
  /** The page goes on below the map, so whoever moves a finger over the map wants to go there. */
  scrolls?: boolean
}

/** A map in the dark, drawn anew for every picture. It fills its box, and the camera keeps what matters in the opening. */
export function Night({ sheet, scene, opening, label, scrolls }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const now = useRef(scene)
  useLayoutEffect(() => {
    now.current = scene
  }, [scene])

  useEffect(() => {
    const canvas = ref.current!
    const g = canvas.getContext('2d')!
    const colors = paletteOf(canvas)
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
    let camera: Camera | undefined
    let last = performance.now()
    let request = 0
    let held: { x: number; y: number; id: number; since: number } | undefined

    const spotOf = (at: { x: number; y: number }) => {
      const box = canvas.getBoundingClientRect()
      return camera!.toMap(at.x - box.left, at.y - box.top)
    }
    const draw = (at: number) => {
      request = requestAnimationFrame(draw)
      // A picture is as old as its frame, and the first frame can have begun before this did.
      const seconds = Math.min(Math.max(at - last, 0) / 1000, LONGEST)
      last = at
      const [width, height] = [canvas.clientWidth, canvas.clientHeight]
      if (!width || !height || !opening.current) return
      const sharp = Math.min(window.devicePixelRatio || 1, 2)
      if (canvas.width !== Math.round(width * sharp) || canvas.height !== Math.round(height * sharp)) {
        canvas.width = Math.round(width * sharp)
        canvas.height = Math.round(height * sharp)
      }
      const [outer, inner] = [canvas.getBoundingClientRect(), opening.current.getBoundingClientRect()]
      const frame: Frame = { left: inner.left - outer.left, top: inner.top - outer.top, width: inner.width, height: inner.height }
      const look = now.current.direct(seconds, frame)
      camera ??= new Camera(look, frame)
      camera.follow(look, frame, seconds, calm.matches ? Infinity : (look.quickness ?? 3))
      if (held && at - held.since > 1000 / LOOKS) {
        held.since = at
        now.current.point?.(spotOf(held), false)
      }
      g.setTransform(sharp, 0, 0, sharp, 0, 0)
      now.current.paint(new Brush(g, camera, sheet, colors, width, height, frame, at / 1000))
    }

    const down = (e: PointerEvent) => {
      if (!e.isPrimary || !camera) return
      held = { x: e.clientX, y: e.clientY, id: e.pointerId, since: performance.now() }
      canvas.setPointerCapture(e.pointerId)
      now.current.point?.(spotOf(held), true)
    }
    const move = (e: PointerEvent) => {
      if (held?.id === e.pointerId) [held.x, held.y] = [e.clientX, e.clientY]
    }
    const up = () => (held = undefined)
    const click = (e: MouseEvent) => camera && now.current.tap?.(spotOf(e))
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    canvas.addEventListener('pointerup', up)
    canvas.addEventListener('pointercancel', up)
    canvas.addEventListener('click', click)
    request = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(request)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('click', click)
    }
  }, [sheet, opening])

  return <canvas ref={ref} role="img" aria-label={label} className={`absolute inset-0 size-full select-none ${scrolls ? '' : 'touch-none'}`} />
}
