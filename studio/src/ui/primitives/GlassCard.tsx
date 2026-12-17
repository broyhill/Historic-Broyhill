import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { cn } from '../lib/cn'

type Props = HTMLAttributes<HTMLElement> & {
  ref?: Ref<HTMLElement>
  as?: 'article' | 'section' | 'div' | 'aside'
  /** Rises 4px on hover (KPI cards, goals). Turned off automatically on touch screens. */
  lift?: boolean
  /** Filled with the accent color (highlighted KPI). */
  accent?: boolean
  padding?: 'none' | 'sm' | 'md'
}

export function GlassCard({ as: Tag = 'article', lift, accent, padding = 'md', className, ref, ...rest }: Props) {
  return (
    <Tag
      ref={ref as Ref<never>}
      className={cn(
        'relative min-w-0 rounded-card',
        accent ? 'border-transparent bg-accent text-accent-fg' : 'glass',
        padding === 'md' && 'p-4 sm:px-[18px]',
        padding === 'sm' && 'p-3',
        lift && 'lift transition-transform duration-300 ease-[var(--ease-out-expo)] hover:-translate-y-1',
        className,
      )}
      {...rest}
    />
  )
}

export function CardHeader({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h3 className="m-0 text-[14.5px] font-medium">{title}</h3>
        {description && <p className="mt-0.5 text-xs text-fg-3">{description}</p>}
      </div>
      {action}
    </div>
  )
}
