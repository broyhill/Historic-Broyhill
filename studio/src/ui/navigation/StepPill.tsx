import { useRef } from 'react'
import { cn } from '../lib/cn'
import { useSlidingPill } from '../lib/useSlidingPill'

/** Steps in a compact pill: the highlight slides to the current one and completed steps get a drawn check. */
export function StepPill({ steps, current, 'aria-label': ariaLabel = 'Steps' }: { steps: string[]; current: number; 'aria-label'?: string }) {
  const ref = useRef<HTMLOListElement>(null)
  const pill = useSlidingPill(ref, current)
  return (
    <ol ref={ref} aria-label={ariaLabel} className="glass relative flex w-fit max-w-full items-center rounded-full p-1">
      <span aria-hidden style={pill} className="absolute inset-y-1 rounded-full bg-accent shadow-accent" />
      {steps.map((label, i) => (
        <li
          key={label}
          data-pill-active={i === current}
          aria-current={i === current ? 'step' : undefined}
          className={cn('relative z-10 flex h-9 items-center gap-1.5 px-3 text-[12.5px] transition-colors delay-75 duration-300 sm:px-4', i === current ? 'font-medium text-accent-fg' : i < current ? 'text-fg-2' : 'text-fg-3')}
        >
          {i < current && (
            <svg viewBox="0 0 24 24" className="size-3.5 text-ink" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="m5 12.5 4.5 4.5L19 7.5" className="[stroke-dasharray:24] [animation:wz-check_.5s_.15s_cubic-bezier(.65,0,.35,1)_both]" />
            </svg>
          )}
          {label}
          {i < current && <span className="sr-only"> (completed)</span>}
        </li>
      ))}
    </ol>
  )
}
