import { useEffect, useRef, useState } from 'react'

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Moves from 0 to `count`, one step every `every` ms, after `delay` ms.
 * Only starts when `enabled` is true and restarts when `run` changes (e.g. a "replay" button).
 * With reduced motion, it goes straight to the end.
 */
export function useSequence(count: number, { every = 450, delay = 250, enabled = true, run }: { every?: number; delay?: number; enabled?: boolean; run?: unknown } = {}) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!enabled) return
    const ids: number[] = []
    const skip = reduced()
    ids.push(window.setTimeout(() => setN(skip ? count : 0), 0))
    if (!skip) for (let i = 1; i <= count; i++) ids.push(window.setTimeout(() => setN(i), delay + i * every))
    return () => ids.forEach((id) => window.clearTimeout(id))
  }, [count, every, delay, enabled, run])
  return n
}

/** Turns true (once) when the element enters the screen. */
export function useInView<T extends Element>(threshold = 0.3) {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el || seen) return
    if (typeof IntersectionObserver === 'undefined') { const id = window.setTimeout(() => setSeen(true), 0); return () => window.clearTimeout(id) }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } }, { threshold })
    io.observe(el)
    return () => io.disconnect()
  }, [seen, threshold])
  return [ref, seen] as const
}
