import { useEffect, useEffectEvent, useState } from 'react'

/**
 * What [read] says right now. The map moves sixty times a second and React does not have to know. So the words around it
 * look at it before every picture, and are written anew only when what they say has changed.
 */
export function useLive<T extends string | number | boolean | undefined>(read: () => T): T {
  const [value, setValue] = useState(read)
  const look = useEffectEvent(() => setValue(read()))
  useEffect(() => {
    let request = 0
    const next = () => {
      look()
      request = requestAnimationFrame(next)
    }
    next()
    return () => cancelAnimationFrame(request)
  }, [])
  return value
}

const DIRECTIONS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  KeyW: [0, -1],
  ArrowDown: [0, 1],
  KeyS: [0, 1],
  ArrowLeft: [-1, 0],
  KeyA: [-1, 0],
  ArrowRight: [1, 0],
  KeyD: [1, 0],
}

interface Keys {
  /** In which direction somebody pushes. 0, 0 when they let go. */
  steer?: (dx: number, dy: number) => void
  act?: () => void
}

/** The keys that people know from the game. */
export function useKeys({ steer, act }: Keys) {
  const onSteer = useEffectEvent((dx: number, dy: number) => steer?.(dx, dy))
  const onAct = useEffectEvent(() => act?.())
  const [steers, acts] = [Boolean(steer), Boolean(act)]
  useEffect(() => {
    const held = new Set<string>()
    const push = () => {
      const sum = [...held].reduce<[number, number]>(([x, y], key) => [x + DIRECTIONS[key]![0], y + DIRECTIONS[key]![1]], [0, 0])
      onSteer(...sum)
    }
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (steers && e.code in DIRECTIONS) {
        e.preventDefault()
        if (held.has(e.code)) return
        held.add(e.code)
        push()
      } else if (acts && e.code === 'Space') {
        // Otherwise the space bar would press the button that was clicked last.
        e.preventDefault()
        if (!e.repeat) onAct()
      }
    }
    const up = (e: KeyboardEvent) => {
      if (held.delete(e.code)) push()
      if (acts && e.code === 'Space') e.preventDefault()
    }
    const lost = () => {
      if (!held.size) return
      held.clear()
      push()
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', lost)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', lost)
      lost()
    }
  }, [steers, acts])
}
