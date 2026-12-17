import { useId } from 'react'
import { cn } from '../lib/cn'
import { useSequence } from '../lib/useSequence'

/**
 * Series that draws itself from left to right (e.g. records per hour), with the planned line
 * dashed underneath and a glowing dot at the tip. Values from 0 to `max`.
 */
export function WaveChart({ values, planned, max, xLabels, yTicks, label, enabled = true, run, className }: {
  values: number[]
  planned?: number[]
  max: number
  xLabels: string[]
  yTicks?: string[]
  label: string
  enabled?: boolean
  run?: unknown
  className?: string
}) {
  const id = useId().replace(/:/g, '')
  const n = useSequence(1, { every: 1, delay: 150, enabled, run })
  const W = 300, H = 120
  const pt = (arr: number[], i: number) => [(i / (arr.length - 1)) * W, H - (arr[i] / max) * H] as const
  const smooth = (arr: number[]) => arr.map((_, i) => {
    const [x, y] = pt(arr, i)
    if (i === 0) return `M${x} ${y}`
    const [px, py] = pt(arr, i - 1)
    const cx = (px + x) / 2
    return `C${cx} ${py} ${cx} ${y} ${x} ${y}`
  }).join(' ')
  const line = smooth(values)
  const [ex, ey] = pt(values, values.length - 1)
  const on = n >= 1

  return (
    <figure className={cn('m-0', className)}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
        <div className="relative min-w-0">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-32 w-full overflow-visible sm:h-36" preserveAspectRatio="none" role="img" aria-label={label}>
          <defs>
            <linearGradient id={`wf${id}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--ac)" stopOpacity=".28" />
              <stop offset="1" stopColor="var(--ac)" stopOpacity="0" />
            </linearGradient>
            <clipPath id={`wc${id}`}><rect x="0" y="-10" height={H + 20} width={W + 10} className="origin-left transition-transform duration-[2400ms] ease-[var(--ease-in-out)] [transform-box:fill-box]" style={{ transform: `scaleX(${on ? 1 : 0})` }} /></clipPath>
          </defs>
          {planned && <path d={smooth(planned)} fill="none" stroke="var(--tx3)" strokeWidth="1" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />}
          <g clipPath={`url(#wc${id})`}>
            <path d={`${line} L${W} ${H} L0 ${H} Z`} fill={`url(#wf${id})`} />
            <path d={line} fill="none" stroke="var(--tx)" strokeWidth="1.6" vectorEffect="non-scaling-stroke" />
          </g>
        </svg>
        <span
          aria-hidden
          className={cn('pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-fg shadow-[0_0_0_4px_color-mix(in_srgb,var(--tx)_18%,transparent),0_0_18px_var(--tx)] transition-opacity delay-[2200ms] duration-300', on ? 'opacity-100' : 'opacity-0')}
          style={{ left: `${(ex / W) * 100}%`, top: `${(ey / H) * 100}%` }}
        />
        </div>
        {yTicks && <div className="flex h-32 flex-col justify-between text-right text-[10.5px] text-fg-3 tabular-nums sm:h-36">{yTicks.map((t) => <span key={t}>{t}</span>)}</div>}
      </div>
      <figcaption className="mt-2 flex justify-between pr-9 text-[10.5px] text-fg-3">{xLabels.map((x) => <span key={x}>{x}</span>)}</figcaption>
    </figure>
  )
}
