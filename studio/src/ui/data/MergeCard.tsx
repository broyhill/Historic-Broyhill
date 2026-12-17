import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cn } from '../lib/cn'
import { useSequence } from '../lib/useSequence'

/**
 * Duplicate records merging into one: the copies slide under the main card,
 * the counter goes from N to 1 and the applied rules appear one by one.
 */
export function MergeCard({ name, lines, count, rules, footer, enabled = true, run }: {
  name: string
  /** Lines below the name (job title, company). */
  lines: string[]
  /** How many records became one. */
  count: number
  /** E.g. ["Latest job title", "Verified email", "Owner kept"]. */
  rules: string[]
  footer?: ReactNode
  enabled?: boolean
  run?: unknown
}) {
  // 0: apart · 1: merging · 2: merged · 3..: rules · last: footer
  const n = useSequence(3 + rules.length, { every: 650, delay: 500, enabled, run })
  const merged = n >= 2
  return (
    <div>
      <div className="relative pb-5">
        {[2, 1].map((k) => (
          <div
            key={k}
            aria-hidden
            className="absolute inset-x-3 top-0 h-full rounded-2xl border border-line bg-g2 transition-[transform,opacity] duration-700 ease-[var(--ease-in-out)]"
            style={{ transform: merged ? 'translateY(0) scale(.96)' : `translateY(${k * 12}px) scale(${1 - k * 0.03})`, opacity: merged ? 0 : 0.8 - k * 0.2 }}
          />
        ))}
        <div className="relative grid grid-cols-[minmax(0,1fr)_auto] gap-4 rounded-2xl border border-out bg-glass p-4 sm:grid-cols-[minmax(0,1fr)_1px_auto]">
          <div className="min-w-0">
            <b className="block text-[22px] leading-tight font-normal tracking-tight">{name}</b>
            {lines.map((l) => <span key={l} className="block truncate text-xs text-fg-2">{l}</span>)}
            <div className="mt-3 flex items-end gap-2 text-[30px] leading-none font-light tabular-nums">
              <span className={cn('transition-opacity duration-500', merged && 'opacity-50')}>{count}</span>
              <span className="mb-1 text-[11px] text-fg-3">records</span>
              <span className="mb-1 text-base text-fg-3" aria-hidden>→</span>
              <span className={cn('transition-[opacity,transform] duration-500', merged ? 'opacity-100' : 'translate-y-1 opacity-0')}>1</span>
            </div>
          </div>
          <span className="hidden bg-line sm:block" aria-hidden />
          <ul className="grid content-center gap-2 text-[12px] text-fg-2">
            {rules.map((r, i) => (
              <li key={r} className={cn('flex items-center gap-2 transition-[opacity,transform] duration-500', n >= 3 + i ? 'opacity-100' : 'translate-x-1 opacity-0')}>
                <Check className="size-3.5 text-ink" strokeWidth={2.5} aria-hidden />{r}
              </li>
            ))}
          </ul>
        </div>
      </div>
      {footer && <div className={cn('flex justify-center transition-[opacity,transform] duration-500', n >= 3 + rules.length ? 'opacity-100' : 'translate-y-1 opacity-0')}>{footer}</div>}
    </div>
  )
}
