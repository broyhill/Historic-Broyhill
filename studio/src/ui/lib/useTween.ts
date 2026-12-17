import { useEffect, useRef, useState } from 'react'

const EASE = {
  out: (t: number) => 1 - (1 - t) ** 4,
  /** Goes a little past the target and comes back, like a needle. */
  back: (t: number) => 1 + 2 * (t - 1) ** 3 + (t - 1) ** 2,
}

/**
 * Animates a list of numbers: from 0 on the first run (`enter` ms, after `delay`), then from wherever it is to the new values (`ms`).
 * The list may change length. With reduced motion it goes straight to the end.
 */
export function useTween(to: number[], { ms = 700, enter = 1500, delay = 0, ease = 'out' }: { ms?: number; enter?: number; delay?: number; ease?: keyof typeof EASE } = {}) {
  const [values, setValues] = useState<number[]>(() => to.map(() => 0))
  const current = useRef<number[]>([])
  const entered = useRef(false)
  const key = to.join()
  useEffect(() => {
    const goal = key.split(',').map(Number)
    const from = goal.map((_, i) => current.current[i] ?? 0)
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const length = still ? 0 : entered.current ? ms : enter
    const start = performance.now() + (still || entered.current ? 0 : delay)
    let raf = 0
    const step = (now: number) => {
      const t = length === 0 ? 1 : Math.min(1, Math.max(0, (now - start) / length))
      current.current = goal.map((v, i) => from[i] + (v - from[i]) * EASE[ease](t))
      setValues(current.current)
      if (t < 1) raf = requestAnimationFrame(step)
      else entered.current = true
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [key, ms, enter, delay, ease])
  return values
}
