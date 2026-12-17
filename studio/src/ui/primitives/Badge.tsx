import type { ReactNode } from 'react'
import { cn } from '../lib/cn'

export type BadgeTone = 'neutral' | 'success' | 'warning' | 'danger' | 'solid'

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-g3 text-fg-2',
  success: 'bg-soft text-ink',
  warning: 'bg-warn/15 text-warn',
  danger: 'bg-bad/15 text-bad',
  solid: 'bg-accent text-accent-fg',
}

export function Badge({
  tone = 'neutral',
  dot,
  live,
  children,
  onRemove,
  className,
}: {
  tone?: BadgeTone
  /** Color of a dot on the left (e.g. status). */
  dot?: string
  /** Pulsing dot, for "live" states. */
  live?: boolean
  children: ReactNode
  onRemove?: () => void
  className?: string
}) {
  return (
    <span className={cn('inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-[11.5px] font-medium', tones[tone], className)}>
      {live && <span className="size-1.5 rounded-full bg-accent [animation:pulse-dot_2s_infinite]" aria-hidden />}
      {dot && <span className="size-2 rounded-full" style={{ background: dot }} aria-hidden />}
      {children}
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${typeof children === 'string' ? children : ''}`.trim()}
          className="-mr-1 grid size-4 place-items-center rounded-full bg-black/10 text-[10px]"
        >
          ×
        </button>
      )}
    </span>
  )
}
