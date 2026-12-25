import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { MapSheet } from '../data/types'

export interface Stage {
  width: number
  height: number
  /** Pixels per centimeter. */
  scale: number
  left: number
  top: number
  at: (x: number, y: number) => [number, number]
}

/** Fits a map into whatever room the layout gives it. */
export function useStage(box: MapSheet['box']) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })

  useLayoutEffect(() => {
    const el = ref.current!
    const measure = () => setSize({ width: el.clientWidth, height: el.clientHeight })
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(el)
    return () => watch.disconnect()
  }, [])

  const stage = useMemo<Stage>(() => {
    const { width, height } = size
    const [x, y, w, h] = box
    const scale = Math.max(Math.min(width / w, height / h), 1e-4)
    const left = (width - w * scale) / 2 - x * scale
    const top = (height - h * scale) / 2 - y * scale
    return { width, height, scale, left, top, at: (px, py) => [left + px * scale, top + py * scale] }
  }, [size, box])

  return [ref, stage] as const
}

/** Utility is measured an arm's length ahead of the player, which can be inside a wall. Marks go to the nearest bit of floor. */
export function useFloor(sheet: MapSheet): (x: number, y: number) => [number, number] {
  return useMemo(() => {
    const floor = new Path2D(sheet.floor[0])
    const g = document.createElement('canvas').getContext('2d')!
    return (x, y) => {
      for (let r = 0; r <= 600; r += 50) {
        for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) {
          const [px, py] = [x + r * Math.cos(a), y + r * Math.sin(a)]
          if (g.isPointInPath(floor, px, py, 'evenodd')) return [px, py]
        }
      }
      return [x, y]
    }
  }, [sheet])
}

interface Box {
  /** Its center. */
  x: number
  y: number
  w: number
  h: number
}

const apart = (a: Box, b: Box) => Math.abs(a.x - b.x) * 2 >= a.w + b.w || Math.abs(a.y - b.y) * 2 >= a.h + b.h

/** About how wide a callout is in pixels. Korean letters are square. */
const widthOf = (label: string) => [...label].reduce((sum, c) => sum + (c >= '가' ? 10.2 : 5.4), 4)

/** On a small map the callouts run into each other. Each one stays only if it is clear of what is already there. */
export function legible<T extends { label: string; x: number; y: number }>(callouts: T[], taken: Box[]): T[] {
  const boxes = [...taken]
  return callouts.filter(({ label, x, y }) => {
    const box = { x, y, w: widthOf(label), h: 12 }
    if (!boxes.every((b) => apart(b, box))) return false
    boxes.push(box)
    return true
  })
}

/** What a site costs is written on a tag below its letter, or above it when a mark is in the way. */
export const TAG = { h: 24, away: 38 }
export function tagSide(site: { x: number; y: number }, marks: { x: number; y: number }[], size: number, width: number): 1 | -1 {
  const free = (side: number) =>
    marks.every((m) => apart({ x: site.x, y: site.y + side * TAG.away * size, w: width * size, h: TAG.h * size }, { x: m.x, y: m.y, w: 28 * size, h: 28 * size }))
  return !free(1) && free(-1) ? -1 : 1
}

export interface Glyph {
  key: string
  x: number
  y: number
  r: number
}

/** Moves glyphs that would cover each other apart, as little as possible. */
export function spread<T extends Glyph>(glyphs: T[], gap = 3): (T & { fromX: number; fromY: number })[] {
  const out = glyphs.map((g) => ({ ...g, fromX: g.x, fromY: g.y }))
  for (let step = 0; step < 60; step++) {
    let moved = false
    for (let i = 0; i < out.length; i++) {
      for (let j = i + 1; j < out.length; j++) {
        const a = out[i]!
        const b = out[j]!
        const need = a.r + b.r + gap
        let dx = b.x - a.x
        let dy = b.y - a.y
        let d = Math.hypot(dx, dy)
        if (d >= need) continue
        if (d < 0.01) [dx, dy, d] = [1, i - j, Math.hypot(1, i - j)]
        const push = (need - d) / 2 / d
        a.x -= dx * push
        a.y -= dy * push
        b.x += dx * push
        b.y += dy * push
        moved = true
      }
    }
    if (!moved) break
  }
  return out
}
