import { Fragment } from 'react'
import { cn } from '../lib/cn'

/**
 * Glass Stepper.
 * - Current: soft waves growing behind the number + halo.
 * - Completed: filled with the accent color and a drawn check.
 * - Pending: outline only.
 */
export function Stepper({
  steps,
  current,
  completed = false,
  maxReached = current,
  onStepClick,
  'aria-label': ariaLabel = 'Steps',
}: {
  steps: string[]
  current: number
  /** All completed (e.g. after publishing). Stops the pulse. */
  completed?: boolean
  /** Furthest step visited so far: up to it, steps are clickable. */
  maxReached?: number
  onStepClick?: (index: number) => void
  'aria-label'?: string
}) {
  return (
    <nav aria-label={ariaLabel} className="flex items-start justify-start overflow-x-auto px-2.5 pt-7 pb-5 md:justify-center-safe">
      {steps.map((label, i) => {
        const done = completed || i < current
        const isCurrent = !completed && i === current
        const clickable = !!onStepClick && !completed && i !== current && i <= maxReached
        return (
          <Fragment key={label}>
            {i > 0 && (
              <span aria-hidden className="relative mt-[21px] h-0.5 shrink-0 basis-[18px] overflow-hidden rounded bg-out md:min-w-3 md:shrink md:basis-14">
                <i className={cn('absolute inset-0 origin-left scale-x-0 bg-accent transition-transform duration-700 ease-[var(--ease-in-out)]', (completed || i <= current) && 'scale-x-100')} />
              </span>
            )}
            <button
              type="button"
              disabled={!clickable}
              aria-current={isCurrent ? 'step' : undefined}
              aria-label={`Step ${i + 1}: ${label} (${done ? 'completed' : isCurrent ? 'current' : 'pending'})`}
              onClick={() => clickable && onStepClick?.(i)}
              className="group flex w-[86px] shrink-0 flex-col items-center gap-2.5 md:w-[118px] md:min-w-[86px] md:shrink"
            >
              <span className="relative grid size-11 place-items-center">
                {isCurrent &&
                  [0, 0.93, 1.86].map((d) => (
                    <span
                      key={d}
                      aria-hidden
                      className="pointer-events-none absolute inset-0 rounded-full bg-accent opacity-0 [animation:wz-ripple_2.8s_cubic-bezier(.22,1,.36,1)_infinite]"
                      style={{ animationDelay: `${d}s` }}
                    />
                  ))}
                <span
                  className={cn(
                    'relative z-10 grid size-11 place-items-center rounded-full border-2 text-[15px] font-semibold transition-[background-color,border-color,color,box-shadow,transform] duration-[450ms] ease-[var(--ease-spring)]',
                    done && 'border-accent bg-accent text-accent-fg',
                    isCurrent && 'scale-105 border-accent bg-pop text-ink shadow-[0_0_0_5px_var(--soft)]',
                    !done && !isCurrent && 'border-out bg-pop text-fg-3',
                    clickable && 'group-hover:scale-105',
                  )}
                >
                  {done ? (
                    <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                      <path d="m5 12.5 4.5 4.5L19 7.5" className="[stroke-dasharray:24] [animation:wz-check_.5s_.1s_cubic-bezier(.65,0,.35,1)_both]" />
                    </svg>
                  ) : (
                    i + 1
                  )}
                </span>
              </span>
              <span className={cn('text-[11.5px] whitespace-nowrap transition-colors md:text-[13.5px]', isCurrent ? 'font-medium text-fg' : done ? 'text-fg-2' : 'text-fg-3')}>
                {label}
              </span>
            </button>
          </Fragment>
        )
      })}
    </nav>
  )
}
