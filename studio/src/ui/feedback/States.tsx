import type { ReactNode } from 'react'
import { AlertTriangle, Inbox } from 'lucide-react'
import { cn } from '../lib/cn'
import { Button } from '../primitives/Button'

export function EmptyState({ icon, title, description, action, className }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode; className?: string }) {
  return (
    <div className={cn('flex min-h-60 flex-col items-center justify-center gap-2.5 p-6 text-center', className)}>
      <span className="grid size-14 place-items-center rounded-[18px] bg-soft text-ink [animation:float_4s_ease-in-out_infinite]">{icon ?? <Inbox className="size-5" aria-hidden />}</span>
      <b className="font-medium">{title}</b>
      {description && <p className="max-w-sm text-[13px] text-fg-2">{description}</p>}
      {action}
    </div>
  )
}

export function ErrorState({ message = 'Could not load.', onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex min-h-60 flex-col items-center justify-center gap-2.5 p-6 text-center">
      <span className="grid size-14 place-items-center rounded-[18px] bg-bad/15 text-bad"><AlertTriangle className="size-5" aria-hidden /></span>
      <b className="font-medium">{message}</b>
      {onRetry && <Button size="sm" onClick={onRetry}>Try again</Button>}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <span aria-hidden className={cn('block animate-pulse rounded-lg bg-g3', className)} />
}

/** Progress ring (goals, record completeness). */
export function ProgressRing({ value, size = 74, label }: { value: number; size?: number; label?: string }) {
  const c = 2 * Math.PI * 22
  return (
    <span className="relative grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={label ?? `${Math.round(value)}%`}>
      <svg viewBox="0 0 56 56" width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="28" cy="28" r="22" fill="none" strokeWidth="6" className="stroke-g3" />
        <circle
          cx="28" cy="28" r="22" fill="none" strokeWidth="6" strokeLinecap="round" className="stroke-accent transition-[stroke-dashoffset] duration-700 ease-[var(--ease-in-out)]"
          strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, Math.max(0, value)) / 100)}
        />
      </svg>
      <b className="text-base font-semibold tabular-nums">{Math.round(value)}%</b>
    </span>
  )
}

export function Progress({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cn('h-1.5 overflow-hidden rounded-full bg-g3', className)} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <i className="block h-full rounded-full bg-accent transition-[width] duration-700 ease-[var(--ease-in-out)]" style={{ width: `${value}%` }} />
    </div>
  )
}
