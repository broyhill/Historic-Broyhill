import { useEffect, useState } from 'react'
import { cn } from '../lib/cn'

/**
 * "Live · updated 12s ago": shows that the screen refreshes by itself.
 * Counts the seconds since the last update and goes back to zero every `every` seconds.
 */
export function LiveIndicator({ label = 'Live', every = 30, start = 12, className }: { label?: string; every?: number; start?: number; className?: string }) {
  const [s, setS] = useState(start % every)
  useEffect(() => {
    const id = setInterval(() => setS((v) => (v + 1) % every), 1000)
    return () => clearInterval(id)
  }, [every])
  return (
    <span className={cn('inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full border border-line bg-g2 px-2.5 text-[11.5px] text-fg-2', className)}>
      <span className="size-1.5 rounded-full bg-warn [animation:pulse-dot_2s_infinite]" aria-hidden />
      <span>
        {label} · <span aria-live="off">{s < 2 ? 'updated just now' : `updated ${s}s ago`}</span>
      </span>
    </span>
  )
}
