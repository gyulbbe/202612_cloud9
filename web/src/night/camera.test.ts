import { describe, expect, it } from 'vitest'
import { around, Camera, close, fit, reaching } from './camera'

const screen = { left: 0, top: 0, width: 1000, height: 500 }

describe('the camera', () => {
  it('shows all of a box in the middle of its frame', () => {
    const camera = new Camera(fit([0, 0, 1000, 1000], screen), screen)
    expect(camera.toScreen({ x: 0, y: 0 })).toEqual([250, 0])
    expect(camera.toScreen({ x: 1000, y: 1000 })).toEqual([750, 500])
    expect(camera.toMap(500, 250)).toEqual({ x: 500, y: 500 })
  })

  it('makes a box larger for what is outside it, and leaves it alone otherwise', () => {
    expect(reaching([0, 0, 1000, 500], [{ x: 500, y: 250 }], 50)).toEqual([0, 0, 1000, 500])
    expect(reaching([0, 0, 1000, 500], [{ x: -200, y: 250 }, { x: 500, y: 600 }], 50)).toEqual([-250, 0, 1250, 650])
    expect(reaching([0, 0, 1000, 500], [], 50)).toEqual([0, 0, 1000, 500])
  })

  it('shows so many meters', () => {
    const camera = new Camera(close({ x: 0, y: 0 }, 10, screen), screen)
    expect(camera.toScreen({ x: 0, y: 500 })).toEqual([500, 500])
  })

  it('gets there without a jump, at the same pace on a slow and on a fast screen', () => {
    const [from, to] = [close({ x: 0, y: 0 }, 100, screen), close({ x: 4000, y: 0 }, 25, screen)]
    const [slow, fast] = [new Camera(from, screen), new Camera(from, screen)]
    for (let i = 0; i < 10; i++) slow.follow(to, screen, 0.1, 3)
    for (let i = 0; i < 100; i++) fast.follow(to, screen, 0.01, 3)
    expect(slow.shot.x).toBeCloseTo(fast.shot.x, 6)
    expect(slow.shot.x).toBeGreaterThan(3700)
    expect(slow.shot.x).toBeLessThan(4000)
    expect(slow.shot.scale).toBeCloseTo(fast.shot.scale, 9)
    slow.follow(to, { ...screen, left: 200 }, 1, Infinity)
    expect(slow.shot).toEqual(to)
    expect(slow.toScreen(to)).toEqual([700, 250])
  })

  it('jumps without waiting for the clock', () => {
    const to = close({ x: 4000, y: 0 }, 25, screen)
    const camera = new Camera(close({ x: 0, y: 0 }, 100, screen), screen)
    camera.follow(to, screen, 0, Infinity)
    expect(camera.shot).toEqual(to)
  })

  it('finds the box around some points', () => {
    expect(around([{ x: 10, y: 20 }, { x: -10, y: 40 }], 5)).toEqual([-15, 15, 30, 30])
  })
})
