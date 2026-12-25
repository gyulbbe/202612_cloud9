import { expect, it, vi } from 'vitest'
import { HALF, marksFor } from './live'

it('keeps paper copies clear of live marks and picks', () => {
  const save = vi.fn()
  const marks = marksFor({ habit: '1'.repeat(HALF) }, save, false)

  expect(marks.of('habit')).toBe('.'.repeat(HALF))
  expect(marks.any).toBe(false)
  marks.set(0, '1', 'habit')
  marks.clear()
  expect(save).not.toHaveBeenCalled()
})