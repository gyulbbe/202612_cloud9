import { describe, expect, it } from 'vitest'
import type { Seat } from '../data/types'
import { Ground } from '../rehearsal'
import { Drill } from './drill'
import { filmed } from './tracks'
import { metersTo, Walker } from './walker'

/** Two rooms of 10 by 20 meters with a wall of two meters between them, open at the bottom. */
const ground = new Ground('M0 0 l1000 0 0 1500 200 0 0 -1500 1000 0 0 2000 -2200 0z')

const seat: Seat = {
  agent: 'viper',
  player: 'Nobody',
  start: { label: 'A Site', x: 500, y: 500 },
  setUp: [{ what: 'poison-cloud', place: 'A Site', x: 500, y: 900 }],
  orders: [
    { at: 3, place: 'B Site', x: 1700, y: 500, way: [500, 500, 950, 1600, 1250, 1600, 1700, 500] },
    { at: 15, what: 'snake-bite', place: 'B Site', x: 1700, y: 500 },
  ],
  leftOut: 0,
}

const FRAME = 1 / 60
function play(drill: Drill, each: (second: number) => void = () => {}) {
  drill.begin()
  for (let second = 0; second < drill.ends; second += FRAME) {
    each(second)
    drill.play(second, FRAME)
  }
}

describe('a walker', () => {
  it('goes around the wall as fast as people run', () => {
    const me = new Walker(ground, { x: 500, y: 500 })
    me.go({ x: 1700, y: 500 })
    let seconds = 0
    while (me.walks && seconds < 60) {
      me.step(FRAME)
      expect(ground.isOpen(Math.round(me.at.x), Math.round(me.at.y))).toBe(true)
      seconds += FRAME
    }
    expect(me.at).toEqual({ x: 1700, y: 500 })
    expect(seconds).toBeGreaterThan(24.3 / 5.4)
    expect(seconds).toBeLessThan(25.6 / 5.4)
  })

  it('slides along a wall instead of sticking to it', () => {
    const me = new Walker(ground, { x: 900, y: 500 })
    me.steer(1, 1)
    for (let i = 0; i < 60; i++) me.step(FRAME)
    expect(me.at.x).toBeLessThanOrEqual(1000)
    expect(me.at.y).toBeGreaterThan(750)
    me.steer(0, 0)
    expect(me.walks).toBe(false)
  })

  it('finds the opening right beside it', () => {
    const near = new Walker(ground, { x: 950, y: 1300 })
    near.steer(1, 0)
    for (let i = 0; i < 90; i++) near.step(FRAME)
    expect(near.at.x).toBeGreaterThan(1200)
    const far = new Walker(ground, { x: 950, y: 900 })
    far.steer(1, 0)
    for (let i = 0; i < 90; i++) far.step(FRAME)
    expect(far.at.x).toBeLessThanOrEqual(1000)
    expect(Math.abs(far.at.y - 900)).toBeLessThan(50)
  })
})

describe('a seat on this screen', () => {
  it('asks for the setup first, and only where it belongs', () => {
    const drill = new Drill(seat, ground, { x: 1700, y: 500 })
    expect(drill.next?.what).toBe('poison-cloud')
    expect(drill.act()).toBe(false)
    expect(drill.mine).toBe(false)
    drill.touched()
    expect(drill.mine).toBe(true)
    drill.me.go({ x: 500, y: 900 })
    for (let i = 0; i < 300; i++) drill.prepare(FRAME)
    expect(drill.act()).toBe(true)
    expect(drill.next).toBeUndefined()
    expect(drill.marks.map((m) => m.result)).toEqual(['DONE', 'MISSED'])
  })

  it('plays a perfect round when nobody touches it', () => {
    const drill = new Drill(seat, ground, { x: 1700, y: 500 })
    for (let i = 0; i < 60 * 15; i++) drill.prepare(FRAME)
    expect(drill.alone).toBe(true)
    play(drill)
    expect(drill.marks.map((m) => m.result)).toEqual(['DONE', 'DONE'])
    expect(drill.uses[1]!.at).toBeCloseTo(15, 1)
    expect(drill.ends).toBeCloseTo(18.5, 6)
  })

  it('gives the keys back to whoever touches them, and counts what they really do', () => {
    const drill = new Drill(seat, ground)
    for (let i = 0; i < 60 * 9; i++) drill.prepare(FRAME)
    expect(drill.alone).toBe(true)
    play(drill, (second) => {
      if (second < 4) drill.touched()
      if (Math.abs(second - 4) < FRAME / 2) drill.me.go({ x: 1700, y: 900 })
      if (Math.abs(second - 9) < FRAME / 2) expect(drill.act(second), 'the voice has not asked for it yet').toBe(false)
      if (second > 5 && second < 14) drill.touched()
      if (Math.abs(second - 14) < FRAME / 2) expect(drill.act(second)).toBe(true)
    })
    const [, molly] = drill.marks
    expect(molly!.result).toBe('DONE')
    expect(molly!.meters).toBeCloseTo(4, 1)
    expect(molly!.seconds).toBeCloseTo(-1, 1)
  })

  it('walks back from wherever somebody has left it', () => {
    const drill = new Drill(seat, ground)
    play(drill, (second) => {
      if (second < FRAME) drill.me.go({ x: 1700, y: 1900 })
      if (second < 2) drill.touched()
    })
    expect(drill.alone).toBe(true)
    for (let i = 1; i < drill.trail.length; i++) expect(metersTo(drill.trail[i - 1]!, drill.trail[i]!), `${i / 10} s`).toBeLessThan(1.4)
    expect(drill.marks[1]!.result).toBe('DONE')
  })

  it('knows what the voice wants at any moment', () => {
    const drill = new Drill(seat, ground)
    expect(drill.current(1)).toBeUndefined()
    expect(drill.current(3)?.order.place).toBe('B Site')
    expect(drill.current(3)!.until).toBeGreaterThan(8)
    expect(drill.current(14.5)).toMatchObject({ until: 15, order: { what: 'snake-bite' } })
    expect(drill.ready(8)).toBeUndefined()
    expect(drill.ready(14.5)?.what).toBe('snake-bite')
  })
})

describe('somebody on film', () => {
  it('walks straight from one half second to the next', () => {
    const it = filmed({ agent: 'neon', player: 'Nobody', xy: [0, 0, 100, 0, 100, 200] })
    expect(it.whereAt(0.25)).toEqual({ x: 50, y: 0 })
    expect(it.whereAt(0.625)).toEqual({ x: 100, y: 50 })
    expect(it.whereAt(99)).toEqual({ x: 100, y: 200 })
    expect(metersTo(it.whereAt(0), it.whereAt(1))).toBeCloseTo(2.236, 3)
  })
})
