import { expect, it } from 'vitest'
import { Asking, type Stage } from './scenes'

/** Three answers came from B, two of them from the same corner, one from the link, and one round had none. */
const stage = {
  solo: {
    rehearsal: { habits: [{ place: 'B Site' }] },
    habit: 0,
    seen: '11010',
    answers: [{ label: 'B Site', x: 0, y: 0 }, { label: 'B Back', x: 100, y: 0 }, null, { label: 'B Site', x: 0, y: 300 }, { label: 'C Link', x: 0, y: 2500 }],
  },
  sheet: { callouts: [{ label: 'B Site', x: 300, y: 1000 }, { label: 'C Link', x: 100, y: 2600 }, { label: 'A Long', x: -5000, y: 0 }] },
  ground: { nearest: (x: number, y: number) => [x, y] },
} as unknown as Stage

function pointing(x: number, y: number) {
  const scene = new Asking(stage, true)
  scene.point({ x, y })
  return scene.right
}

it('counts what came from where somebody pointed', () => {
  expect(new Asking(stage, true).right).toEqual({ n: 0 })
  expect(pointing(0, 100)).toEqual({ n: 3 })
  expect(pointing(0, 2500)).toEqual({ n: 1 })
  expect(pointing(-5000, 0)).toEqual({ n: 0 })
})

it('gives whoever knows the site the site, even if they point at another corner of it', () => {
  expect(pointing(300, 1000)).toEqual({ n: 3, place: 'B Site' })
})
