import { useId, useState, type CSSProperties } from 'react'
import { cn } from '../lib/cn'

/** Short legend: the mark carries the color, the text stays in the text color. */
function Key({ className, children }: { className: string; children: string }) {
  return <span className="flex items-center gap-1.5"><i className={cn('size-2 rounded-full', className)} aria-hidden />{children}</span>
}

/**
 * Funnel drawn as a river: the band width at each stage is proportional to the count.
 * Each stage is a button; pass `onSelect` to open that stage's list.
 */
export function FunnelFlow({ stages, onSelect }: { stages: { id: string; label: string; count: number; display: string }[]; onSelect?: (id: string) => void }) {
  const id = useId()
  const [hot, setHot] = useState<number | null>(null)
  const n = stages.length, W = n * 100, H = 100, top = Math.max(...stages.map((s) => s.count)) || 1
  const half = (i: number) => Math.max(4, (stages[Math.min(i, n - 1)].count / top) * 46)
  // Each stage has a straight stretch and a smooth curve down to the next height.
  const edge = (sign: 1 | -1) => stages.map((_, i) => {
    const x = i * 100, y = 50 - sign * half(i), next = 50 - sign * half(i + 1)
    return { x, y, next }
  })
  const up = edge(1), down = edge(-1).reverse()
  const d = `M0 ${up[0].y} ${up.map((p) => `L${p.x + 55} ${p.y} C${p.x + 80} ${p.y} ${p.x + 75} ${p.next} ${p.x + 100} ${p.next}`).join(' ')} L${W} ${down[0].next} ${down.map((p) => `L${p.x + 100} ${p.next} C${p.x + 75} ${p.next} ${p.x + 80} ${p.y} ${p.x + 55} ${p.y} L${p.x} ${p.y}`).join(' ')} Z`
  return (
    <div className="relative">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-24 w-full [animation:wipe-x_1.4s_var(--ease-in-out)_.1s_both] sm:h-28" aria-hidden>
        <defs><linearGradient id={id} x1="0" x2="1" y1="0" y2="0"><stop offset="0" stopColor="var(--ac)" stopOpacity=".28" /><stop offset="1" stopColor="var(--ac)" /></linearGradient></defs>
        <path d={d} fill={`url(#${id})`} />
      </svg>
      <div className="relative grid" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {stages.map((s, i) => (
          <button
            key={s.id}
            type="button"
            onClick={() => onSelect?.(s.id)}
            onPointerEnter={() => setHot(i)}
            onPointerLeave={() => setHot(null)}
            aria-label={`${s.label}: ${s.count} deals, ${s.display}`}
            className={cn('flex flex-col items-start rounded-xl px-1.5 pt-1.5 pb-[104px] text-left transition-colors sm:px-3 sm:pb-[124px]', i > 0 && 'border-l border-line', hot === i && 'bg-g2')}
          >
            <span className="w-full truncate text-[11px] text-fg-2 sm:text-[12.5px]">{s.label}</span>
            <b className="text-lg leading-tight font-medium tabular-nums sm:text-2xl">{s.count}</b>
            <span className="text-[11px] text-fg-3 tabular-nums sm:text-xs">{s.display}</span>
            <span className="mt-1 h-4 w-full truncate text-[11px] text-ink tabular-nums">{i > 0 && `${Math.round((s.count / stages[i - 1].count) * 100)}%`}<span className="max-sm:hidden">{i > 0 && ` of ${stages[i - 1].label}`}</span></span>
          </button>
        ))}
      </div>
    </div>
  )
}

/** Goal track: actual, pace expected by today and closing forecast, on the same scale. */
export function PaceTrack({ value, target, pace, forecast, format }: { value: number; target: number; pace: number; forecast: number; format: (n: number) => string }) {
  const max = Math.max(target, forecast) * 1.04
  const at = (n: number) => `${(n / max) * 100}%`
  return (
    <div role="img" aria-label={`${format(value)} of ${format(target)} reached. Expected by today: ${format(pace)}. Forecast: ${format(forecast)}.`}>
      <div className="relative h-5 rounded-full bg-g3">
        <div className="absolute inset-y-0 left-0 rounded-full border-y border-r border-dashed border-ink/60 bg-soft" style={{ width: at(forecast) }} />
        <div className="absolute inset-y-0 left-0 origin-left rounded-full bg-accent [animation:grow-x_1.2s_var(--ease-out-expo)_both]" style={{ width: at(value) }} />
        <i className="absolute -inset-y-1.5 w-0.5 -translate-x-1/2 rounded bg-fg" style={{ left: at(pace) }} />
        <i className="absolute -inset-y-1.5 w-0.5 -translate-x-1/2 rounded bg-fg-3" style={{ left: at(target) }} />
      </div>
      <div className="relative mt-2.5 h-4 text-[11px] text-fg-3">
        <span className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: at(pace) }}>Expected today</span>
        <span className="absolute right-0 whitespace-nowrap">Goal {format(target)}</span>
      </div>
    </div>
  )
}

/** Month as a calendar: the stronger the color, the higher the day's value. Future days stay hollow. */
export function HeatCalendar({ values, days, offset, today, format }: {
  /** Value per day, starting on day 1; days without a value count as zero. */
  values: number[]
  days: number
  /** Which column day 1 falls on (0 = Monday). */
  offset: number
  today: number
  format: (n: number) => string
}) {
  const [day, setDay] = useState(today)
  const top = Math.max(...values) || 1
  const v = values[day - 1] ?? 0
  return (
    <div>
      <div className="grid grid-cols-7 gap-1 text-center text-[10.5px] text-fg-3">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} aria-hidden>{d}</span>)}
        {Array.from({ length: days }, (_, i) => {
          // The color stops at 38% so the day number stays readable in every theme.
          const n = i + 1, val = values[i] ?? 0, future = n > today, a = val ? Math.round(10 + (val / top) * 28) : 0
          const style: CSSProperties = { gridColumnStart: i === 0 ? offset + 1 : undefined, background: val ? `color-mix(in srgb, var(--ac) ${a}%, transparent)` : undefined, animationDelay: `${i * 18}ms` }
          return (
            <button
              key={n}
              type="button"
              disabled={future}
              onPointerEnter={() => !future && setDay(n)}
              onFocus={() => setDay(n)}
              onClick={() => setDay(n)}
              aria-label={`Day ${n}: ${future ? 'not here yet' : val ? format(val) : 'no revenue'}`}
              style={style}
              className={cn(
                'h-8 rounded-lg text-[11px] tabular-nums [animation:scale-in_.45s_var(--ease-out-expo)_both]',
                future ? 'border border-dashed border-line text-fg-3' : val ? 'font-medium text-fg' : 'bg-g2 text-fg-3',
                day === n && !future && 'outline-2 outline-offset-1 outline-fg',
              )}
            >
              {n}
            </button>
          )
        })}
      </div>
      <p className="mt-2.5 flex justify-between text-xs text-fg-3" aria-live="polite"><span>Day {day}{day === today && ' · today'}</span><b className="font-medium text-fg tabular-nums">{v ? format(v) : 'No revenue'}</b></p>
    </div>
  )
}

/** In above zero and out below it. Hover (or tap) a month to see the numbers. */
export function DivergingBars({ labels, up, down, upLabel, downLabel, format }: { labels: string[]; up: number[]; down: number[]; upLabel: string; downLabel: string; format: (n: number) => string }) {
  const [pick, setPick] = useState<number | null>(null)
  const i = Math.min(pick ?? labels.length - 1, labels.length - 1)
  const maxUp = Math.max(...up), maxDown = Math.max(...down), total = maxUp + maxDown
  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-fg-2 tabular-nums">
        <b className="w-8 font-medium text-fg">{labels[i]}</b>
        <Key className="bg-accent">{`${upLabel} ${format(up[i])}`}</Key>
        <Key className="bg-bad">{`${downLabel} ${format(down[i])}`}</Key>
        <span className="ml-auto">Balance <b className="font-medium text-fg">{format(up[i] - down[i])}</b></span>
      </div>
      <div className="flex h-48 gap-0.5 sm:gap-1.5" onPointerLeave={() => setPick(null)}>
        {labels.map((l, k) => (
          <button key={l} type="button" onPointerEnter={() => setPick(k)} onFocus={() => setPick(k)} onClick={() => setPick(k)} aria-label={`${l}: ${upLabel} ${format(up[k])}, ${downLabel} ${format(down[k])}`} className={cn('flex min-w-0 flex-1 flex-col items-center rounded-lg transition-colors', k === i && 'bg-g2')}>
            <span className="flex w-full flex-col items-center justify-end" style={{ flex: maxUp / total }}>
              <i className="block w-[min(22px,62%)] origin-bottom rounded-t-[4px] bg-accent transition-[height] duration-500 [animation:grow-y_.8s_var(--ease-out-expo)_both]" style={{ height: `${(up[k] / maxUp) * 100}%`, animationDelay: `${k * 40}ms` }} />
            </span>
            <span className="h-0.5 w-full bg-line" />
            <span className="flex w-full flex-col items-center" style={{ flex: maxDown / total }}>
              <i className="block w-[min(22px,62%)] origin-top rounded-b-[4px] bg-bad transition-[height] duration-500 [animation:grow-y_.8s_var(--ease-out-expo)_both]" style={{ height: `${(down[k] / maxDown) * 100}%`, animationDelay: `${k * 40 + 160}ms` }} />
            </span>
            <span className="pt-1 text-[10.5px] text-fg-3">{l}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

/** Waterfall: how a starting value became the final one, step by step. The first and the last are totals. */
export function Waterfall({ steps, format }: { steps: { label: string; value: number; total?: boolean }[]; format: (n: number) => string }) {
  const bars = steps.map((s, i) => {
    const before = steps.slice(0, i).reduce((acc, x) => (x.total ? x.value : acc + x.value), 0)
    const from = s.total ? 0 : before, to = s.total ? s.value : before + s.value
    return { ...s, lo: Math.min(from, to), hi: Math.max(from, to) }
  })
  const max = Math.max(...bars.map((b) => b.hi)) * 1.02
  return (
    <div className="flex flex-col gap-2">
      {bars.map((b, i) => (
        <div key={b.label} className="grid grid-cols-[84px_minmax(0,1fr)_74px] items-center gap-3 text-[12.5px] sm:grid-cols-[104px_minmax(0,1fr)_84px]">
          <span className={cn('truncate', b.total ? 'font-medium' : 'text-fg-2')}>{b.label}</span>
          <span className="relative h-7 rounded-md bg-g2">
            <i className={cn('absolute inset-y-0 origin-left rounded-[4px] transition-[left,width] duration-500 [animation:grow-x_.8s_var(--ease-out-expo)_both]', b.total ? 'bg-fg-3' : b.value < 0 ? 'bg-bad' : 'bg-accent')} style={{ left: `${(b.lo / max) * 100}%`, width: `${Math.max(0.8, ((b.hi - b.lo) / max) * 100)}%`, animationDelay: `${i * 110}ms` }} />
          </span>
          <b className="text-right font-medium tabular-nums">{!b.total && (b.value < 0 ? '− ' : '+ ')}{format(Math.abs(b.value))}</b>
        </div>
      ))}
    </div>
  )
}
