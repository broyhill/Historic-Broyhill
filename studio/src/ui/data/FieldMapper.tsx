import type { ReactNode } from 'react'
import { cn } from '../lib/cn'
import { useSequence } from '../lib/useSequence'

export type FieldLink = { from: string; to: string; confidence: number }

const ROW = 40
const GAP = 12

/**
 * Source → target field mapping with curved lines that draw one by one
 * and the confidence of each pair. Below `review` (default 80%) the pair is highlighted for review.
 * `targets` sets the order of the right column; each link points to one of its items.
 */
export function FieldMapper({ source, target, links, targets, review = 80, footer, enabled = true, run }: {
  source: string
  target: string
  links: FieldLink[]
  targets: string[]
  review?: number
  footer?: ReactNode
  enabled?: boolean
  run?: unknown
}) {
  const n = useSequence(links.length, { every: 650, delay: 500, enabled, run })
  const rows = Math.max(links.length, targets.length)
  const h = rows * ROW + (rows - 1) * GAP
  const y = (i: number) => i * (ROW + GAP) + ROW / 2

  return (
    <div>
      <div className="mb-2.5 flex justify-between text-[11.5px] text-fg-3">
        <span className="flex items-center gap-1.5"><i className="size-1.5 rounded-full bg-fg-3" aria-hidden />{source}</span>
        <span className="flex items-center gap-1.5"><i className="size-1.5 rounded-full bg-accent" aria-hidden />{target}</span>
      </div>
      <div className="grid grid-cols-[minmax(0,.85fr)_minmax(22px,.35fr)_minmax(0,1.5fr)]" style={{ gridTemplateRows: `${h}px` }}>
        <ul className="grid content-start gap-3" aria-label={`Fields in ${source}`}>
          {links.map((l) => (
            <li key={l.from} className="block h-10 min-w-0 truncate leading-10 rounded-full bg-g2 px-3 font-mono text-[11.5px] text-fg-2">{l.from}</li>
          ))}
        </ul>
        <svg className="h-full w-full overflow-visible" viewBox={`0 0 100 ${h}`} preserveAspectRatio="none" aria-hidden>
          {links.map((l, i) => {
            const j = Math.max(0, targets.indexOf(l.to))
            const on = i < n
            const low = l.confidence < review
            return (
              <path
                key={l.from}
                d={`M0 ${y(i)} C 50 ${y(i)}, 50 ${y(j)}, 100 ${y(j)}`}
                pathLength={1}
                fill="none"
                vectorEffect="non-scaling-stroke"
                className={cn('transition-[stroke-dashoffset] duration-700 ease-[var(--ease-out-expo)]', low ? 'stroke-warn' : 'stroke-fg-2')}
                strokeWidth={1.25}
                strokeDasharray="1"
                strokeDashoffset={on ? 0 : 1}
              />
            )
          })}
        </svg>
        <ul className="grid content-start gap-3" aria-label={`Fields in ${target}`}>
          {targets.map((t) => {
            const i = links.findIndex((l) => l.to === t)
            const l = links[i]
            const on = i >= 0 && i < n
            const low = !!l && l.confidence < review
            return (
              <li key={t} className={cn('flex h-10 min-w-0 items-center gap-2 rounded-full border pr-1 pl-3 text-[12.5px] transition-[border-color,background-color,opacity] duration-500', on ? (low ? 'border-warn/50 bg-warn/10' : 'border-out bg-glass') : 'border-line bg-g2 opacity-55')}>
                <span className="min-w-0 flex-1 truncate">{t}</span>
                {l && (
                  <span className={cn('grid h-8 min-w-11 shrink-0 place-items-center rounded-full px-1.5 text-[11.5px] font-medium tabular-nums transition-opacity duration-500', low ? 'bg-warn/15 text-warn' : 'bg-g3 text-fg-2', !on && 'opacity-0')}>
                    {l.confidence}%
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      </div>
      {footer && (
        <div className="mt-4">
          <div className="h-px overflow-hidden bg-line"><i className="block h-full bg-accent transition-[width] duration-700 ease-[var(--ease-out-expo)]" style={{ width: `${(n / links.length) * 100}%` }} /></div>
          <div className="mt-2.5 text-[12px] text-fg-2">{footer}</div>
        </div>
      )}
    </div>
  )
}
