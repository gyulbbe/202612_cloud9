import { useEffect } from 'react'

/** Keeps the screen of a phone on. Without the permission for it, it goes dark as usual, and the voice goes on. */
export function useAwake(yes: boolean) {
  useEffect(() => {
    if (!yes || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | undefined
    let left = false
    // It is lost whenever somebody looks at another app.
    const ask = async () => {
      if (document.hidden) return
      try {
        lock = await navigator.wakeLock.request('screen')
        if (left) await lock.release()
      } catch {
        // The battery is low, or nobody has touched the page yet.
      }
    }
    void ask()
    document.addEventListener('visibilitychange', ask)
    return () => {
      left = true
      document.removeEventListener('visibilitychange', ask)
      lock?.release()
    }
  }, [yes])
}
