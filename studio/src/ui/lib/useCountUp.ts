import { useEffect, useState } from 'react'

/** Animates a number from 0 to `target` (out-quart). Restarts when `target` or `key` change. */
export function useCountUp(target: number, duration = 1400, key?: unknown) {
  const [value, setValue] = useState(0)
  useEffect(() => {
    const ms = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : duration
    let raf = 0
    const t0 = performance.now()
    const step = (t: number) => {
      const p = ms === 0 ? 1 : Math.min(1, (t - t0) / ms)
      setValue(target * (1 - Math.pow(1 - p, 4)))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [target, duration, key])
  return value
}
