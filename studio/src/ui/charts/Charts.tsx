import { useId, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { useCountUp } from '../lib/useCountUp'

type Pt = [number, number]
const pts = (vals: number[], w: number, h: number, padT = 10, padB = 6, x0 = 0): Pt[] => {
  const mn = Math.min(...vals), mx = Math.max(...vals), n = vals.length
  return vals.map((v, i) => [x0 + (i / Math.max(1, n - 1)) * (w - x0), padT + (1 - (v - mn) / (mx - mn || 1)) * (h - padT - padB)])
}
const path = (p: Pt[]) => 'M' + p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')

/**
 * Line with area, drawn on mount. `forecastFrom` dashes the end (forecast) and marks "today".
 * Change `animKey` to redraw when the data changes.
 */
export function LineChart({
  values,
  height = 150,
  forecastFrom,
  todayLabel = 'Today',
  startLabel,
  endLabel,
  grid,
  label,
  animKey,
}: {
  values: number[]
  height?: number
  forecastFrom?: number
  todayLabel?: string
  startLabel?: string
  endLabel?: string
  grid?: { y: number; label: string }[] | number
  label: string
  animKey?: unknown
}) {
  const id = useId()
  const W = 520, H = height - (startLabel || endLabel ? 18 : 0)
  const x0 = typeof grid === 'number' || Array.isArray(grid) ? 44 : 0
  const P = pts(values, W, H, 10, 6, x0)
  const cut = forecastFrom ?? P.length - 1
  const hist = path(P.slice(0, cut + 1))
  const area = `${hist} L${P[cut][0].toFixed(1)} ${H} L${x0} ${H} Z`
  const mn = Math.min(...values), mx = Math.max(...values)
  const lines = typeof grid === 'number' ? Array.from({ length: grid }, (_, i) => ({ y: 10 + (i * (H - 16)) / (grid - 1), v: mx - (i * (mx - mn)) / (grid - 1) })) : []
  return (
    <svg key={String(animKey)} viewBox={`0 0 ${W} ${height}`} className="block h-auto w-full overflow-visible" role="img" aria-label={label}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--ac)" stopOpacity=".32" />
          <stop offset="1" stopColor="var(--ac)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {lines.map((g) => (
        <g key={g.y}>
          <line x1={x0} x2={W} y1={g.y} y2={g.y} className="stroke-line" />
          <text x="0" y={g.y + 3} className="fill-fg-3 text-[10px]">{g.v >= 1000 ? `${(g.v / 1000).toFixed(0)}k` : g.v.toFixed(0)}</text>
        </g>
      ))}
      <path d={area} fill={`url(#${id})`} className="animate-[fade-in_1.2s_.7s_both]" />
      {forecastFrom != null && <line x1={P[cut][0]} x2={P[cut][0]} y1="8" y2={H} strokeDasharray="3 4" className="stroke-line" />}
      <path d={hist} fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="stroke-accent [stroke-dasharray:1400] [animation:draw-long_1.8s_cubic-bezier(.65,0,.35,1)_.25s_both]" />
      {forecastFrom != null && (
        <>
          <path d={path(P.slice(cut))} fill="none" strokeWidth="2" strokeDasharray="4 5" className="stroke-fg-3 animate-[fade-in_.8s_1.6s_both]" />
          <circle cx={P[cut][0]} cy={P[cut][1]} r="5" strokeWidth="2" className="fill-bg stroke-accent animate-[ring-in_.5s_1.6s_both]" />
          <circle cx={P[P.length - 1][0]} cy={P[P.length - 1][1]} r="4" className="fill-accent animate-[ring-in_.5s_2s_both]" />
          <text x={P[cut][0]} y={height - 2} textAnchor="middle" className="fill-fg-3 text-[10px]">{todayLabel}</text>
        </>
      )}
      {startLabel && <text x={x0} y={height - 2} className="fill-fg-3 text-[10px]">{startLabel}</text>}
      {endLabel && <text x={W} y={height - 2} textAnchor="end" className="fill-fg-3 text-[10px]">{endLabel}</text>}
    </svg>
  )
}

/** Grouped bars (e.g. in × out). The last one is highlighted; heights transition when data changes. */
export function BarChart({ series, labels, height = 176, format = (v) => String(v), max }: { series: { values: number[]; tone: 'accent' | 'muted' }[]; labels: string[]; height?: number; format?: (v: number) => string; max?: number }) {
  const top = max ?? Math.max(...series.flatMap((s) => s.values)) * 1.05
  return (
    <div>
      <div className="flex items-end gap-1.5 border-b border-line pt-2.5" style={{ height }}>
        {labels.map((lab, i) => (
          <div key={lab + i} className="group relative flex h-full min-w-0 flex-1 items-end gap-[3px]" title={`${lab}: ${series.map((s) => format(s.values[i])).join(' / ')}`}>
            {series.map((s, k) => (
              <div
                key={k}
                className={cn(
                  'min-w-[3px] flex-1 origin-bottom rounded-t-[5px] transition-[height,filter] duration-500 ease-[var(--ease-in-out)] [animation:grow-y_.9s_var(--ease-out-expo)_both] group-hover:brightness-125',
                  s.tone === 'accent' ? 'bg-gradient-to-b from-accent to-accent-2' : 'bg-out',
                  s.tone === 'accent' && i < labels.length - 1 && 'opacity-60',
                )}
                style={{ height: `${Math.max(2, (s.values[i] / top) * 100)}%`, animationDelay: `${i * 45 + k * 80}ms` }}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1.5 text-[10.5px] text-fg-3">{labels.map((l, i) => <span key={l + i} className="min-w-0 flex-1 truncate text-center">{l}</span>)}</div>
    </div>
  )
}

/** Horizontal bars with label and value. */
export function HBars({ items, className }: { className?: string; items: { label: string; value: number; display: ReactNode; color?: string }[] }) {
  const mx = Math.max(...items.map((i) => i.value)) || 1
  return (
    <div className={cn('flex flex-col', className)}>
      {items.map((it, i) => (
        <div key={it.label} className="grid grid-cols-[86px_minmax(0,1fr)_76px] items-center gap-3 py-1.5 text-[12.5px] sm:grid-cols-[110px_minmax(0,1fr)_88px]">
          <span className="truncate text-fg-2">{it.label}</span>
          <div className="h-2 overflow-hidden rounded bg-g3">
            <div className="h-full origin-left rounded transition-[width] duration-500 ease-[var(--ease-in-out)] [animation:grow-x_1s_var(--ease-out-expo)_both]" style={{ width: `${(it.value / mx) * 100}%`, background: it.color ?? 'var(--ac)', animationDelay: `${i * 60}ms` }} />
          </div>
          <b className="text-right font-medium tabular-nums">{it.display}</b>
        </div>
      ))}
    </div>
  )
}

/** Donut with an animated count in the center. */
export function Donut({ value, label, size = 120 }: { value: number; label: string; size?: number }) {
  const v = useCountUp(value, 1200)
  const c = 2 * Math.PI * 48
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${Math.round(value)}% ${label}`}>
      <svg viewBox="0 0 120 120" width={size} height={size} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx="60" cy="60" r="48" fill="none" strokeWidth="12" className="stroke-g3" />
        <circle cx="60" cy="60" r="48" fill="none" strokeWidth="12" strokeLinecap="round" className="stroke-accent" strokeDasharray={`${(v / 100) * c} ${c}`} />
      </svg>
      <span className="text-center"><b className="block text-2xl leading-none font-medium tabular-nums">{Math.round(v)}%</b><span className="text-xs text-fg-3">{label}</span></span>
    </span>
  )
}

/** Semicircular gauge with a needle and an "expected pace" mark. */
export function Gauge({ value, pace, label }: { value: number; pace?: number; label: string }) {
  const v = useCountUp(value, 1600)
  const tick = pace != null ? Math.PI * (pace / 100) : null
  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 200 112" className="w-full max-w-[280px]" role="img" aria-label={`${value.toFixed(1)}% ${label}`}>
        <defs>
          <linearGradient id="gauge-grad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="var(--ac2)" />
            <stop offset="1" stopColor="var(--ac)" />
          </linearGradient>
        </defs>
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" strokeWidth="14" strokeLinecap="round" className="stroke-g3" />
        <path d="M20 100 A80 80 0 0 1 180 100" fill="none" strokeWidth="14" strokeLinecap="round" stroke="url(#gauge-grad)" strokeDasharray={`${(v / 100) * 251.3} 300`} />
        {tick != null && <line x1={100 - 68 * Math.cos(tick)} y1={100 - 68 * Math.sin(tick)} x2={100 - 92 * Math.cos(tick)} y2={100 - 92 * Math.sin(tick)} stroke="#F2C65A" strokeWidth="2.5" strokeLinecap="round" />}
        <g style={{ transform: `rotate(${-90 + v * 1.8}deg)`, transformOrigin: '100px 100px' }}>
          <line x1="100" y1="100" x2="100" y2="40" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </g>
        <circle cx="100" cy="100" r="7" className="fill-fg" />
      </svg>
      <div className="mt-1 text-[30px] leading-tight font-medium tabular-nums">{v.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%</div>
      <p className="text-xs text-fg-3">{label}</p>
    </div>
  )
}
