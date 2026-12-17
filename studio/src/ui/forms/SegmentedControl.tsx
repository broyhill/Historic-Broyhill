import { useRef } from 'react'
import { cn } from '../lib/cn'
import { useSlidingPill } from '../lib/useSlidingPill'

export type SegmentOption<T extends string> = { value: T; label: string }

/**
 * Segmented control with a sliding pill (variant "pill") or underlined tabs (variant "tabs").
 * Same animation as the menu: the leading edge goes first.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  variant = 'pill',
  'aria-label': ariaLabel,
  className,
}: {
  options: SegmentOption<T>[]
  value: T
  onChange: (v: T) => void
  variant?: 'pill' | 'tabs'
  'aria-label': string
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const pill = useSlidingPill(ref, value, 'x')
  const tabs = variant === 'tabs'
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={cn(
        'max-w-full overflow-x-auto',
        tabs ? 'flex w-full border-b border-line' : 'inline-flex rounded-[11px] border border-line bg-g2 p-[3px]',
        className,
      )}
    >
      <div ref={ref} className="relative flex shrink-0">
        <span
          aria-hidden
          style={pill}
          className={cn('absolute', tabs ? 'bottom-[-1px] h-0.5 rounded bg-ink' : 'inset-y-0 rounded-lg bg-accent shadow-[0_6px_16px_-8px_var(--ac)]')}
        />
        {options.map((o) => {
          const on = o.value === value
          return (
            <button
              key={o.value}
              type="button"
              role="tab"
              aria-selected={on}
              data-pill-active={on}
              onClick={() => onChange(o.value)}
              className={cn(
                'relative z-10 whitespace-nowrap transition-colors delay-75 duration-300',
                tabs ? 'h-11 px-4 text-[13.5px]' : 'h-9 px-3 text-xs md:h-7',
                on ? (tabs ? 'font-medium text-fg' : 'font-medium text-accent-fg') : 'text-fg-2 hover:text-fg',
              )}
            >
              {o.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
