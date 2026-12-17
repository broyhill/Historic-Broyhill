import { useEffect, useState } from 'react'
import { cn } from '../lib/cn'

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/**
 * Phrases that type themselves, wait and erase, in a loop.
 * Screen readers get all of them at once; with reduced motion, the first one stays still.
 */
export function TypeLine({ messages, speed = 38, hold = 2200, className }: { messages: string[]; speed?: number; hold?: number; className?: string }) {
  const [still] = useState(reduced)
  const [at, setAt] = useState({ i: 0, n: 0, erasing: false })
  const text = messages[at.i % messages.length]

  useEffect(() => {
    if (still) return
    const full = !at.erasing && at.n >= text.length
    const id = window.setTimeout(
      () => setAt((s) => {
        if (full) return { ...s, erasing: true }
        if (!s.erasing) return { ...s, n: s.n + 1 }
        return s.n > 0 ? { ...s, n: s.n - 1 } : { i: s.i + 1, n: 0, erasing: false }
      }),
      full ? hold : at.erasing ? speed / 2 : speed,
    )
    return () => window.clearTimeout(id)
  }, [at, text, speed, hold, still])

  return (
    <span className={cn('min-w-0', className)}>
      <span className="sr-only">{messages.join('. ')}</span>
      <span aria-hidden className="block truncate">
        {still ? text : text.slice(0, at.n)}
        {!still && <i className="ml-px inline-block h-[1em] w-px translate-y-[2px] bg-current" />}
      </span>
    </span>
  )
}
