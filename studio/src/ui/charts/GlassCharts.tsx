import { useId, type KeyboardEvent, type PointerEvent } from 'react'
import { cn } from '../lib/cn'
import { useTween } from '../lib/useTween'

/** Category colors, in order. They are `--c1` to `--c4` in tokens.css. */
export const CHART_COLORS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)']

type Pt = [number, number]
const TAU = Math.PI * 2
const f = (n: number) => n.toFixed(2)
/** Angle 0 points up and grows clockwise. */
const polar = (x: number, y: number, r: number, a: number): Pt => [x + r * Math.sin(a), y - r * Math.cos(a)]
const at = (x: number, y: number, r: number, a: number) => polar(x, y, r, a).map(f).join(' ')

/** Slice of a ring. With `r0` = 0 it is a slice of a pie. */
function wedge(x: number, y: number, r0: number, r1: number, a0: number, a1: number) {
  const big = a1 - a0 > Math.PI ? 1 : 0
  const outer = `${at(x, y, r1, a0)}A${f(r1)} ${f(r1)} 0 ${big} 1 ${at(x, y, r1, a1)}`
  return r0 === 0 ? `M${f(x)} ${f(y)}L${outer}Z` : `M${outer}L${at(x, y, r0, a1)}A${f(r0)} ${f(r0)} 0 ${big} 0 ${at(x, y, r0, a0)}Z`
}
const smooth = (p: Pt[]) =>
  p.map(([x, y], i) => {
    if (i === 0) return `M${f(x)} ${f(y)}`
    const [a, b] = p[i - 1], c = (a + x) / 2
    return `C${f(c)} ${f(b)} ${f(c)} ${f(y)} ${f(x)} ${f(y)}`
  }).join('')
const needle = (x: number, y: number, tip: number, base: number, a: number, half: number) => `M${at(x, y, tip, a)}L${at(x, y, base, a - half)}L${at(x, y, base, a + half)}Z`

/** From low to high: second, first and third color of the theme. */
const ramp = (t: number) => (t < 0.5 ? `color-mix(in oklab, var(--c1) ${f(t * 200)}%, var(--c2))` : `color-mix(in oklab, var(--c3) ${f((t - 0.5) * 200)}%, var(--c1))`)
/** Black or white, whichever reads better over the color. */
const over = (color: string) => `oklch(from ${color} clamp(0, (0.72 - l) * 1000, 1) 0 0)`
const glow = (color: string, size: number, y = 0, strength = 45) => ({ filter: `drop-shadow(0 ${y}px ${size}px color-mix(in srgb, ${color} ${strength}%, transparent))` })

const SVG = 'block w-full overflow-visible'
const SMALL = 'fill-fg-3 text-[12px]'
/** Axis text of the wide charts. They shrink to half on a phone, so the letters grow. */
const AXIS = 'fill-fg-3 text-[12px] max-sm:text-[20px]'

/** Point with the mouse or a finger, or use the arrow keys, to pick one of `count` items. */
function picker(count: number, value: number, pick: (i: number) => void) {
  const point = (e: PointerEvent) => {
    const k = (e.target as Element).closest('[data-k]')?.getAttribute('data-k')
    if (k != null && Number(k) !== value) pick(Number(k))
  }
  return {
    tabIndex: 0,
    role: 'slider',
    'aria-valuemin': 1,
    'aria-valuemax': count,
    'aria-valuenow': value + 1,
    onPointerMove: point,
    onPointerDown: point,
    onKeyDown: (e: KeyboardEvent) => {
      const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key]
      if (!step) return
      e.preventDefault()
      pick((value + step + count) % count)
    },
  }
}

/** Thick gauge made of segments, with a pointer and the number in the middle. */
export function SegmentGauge({ value, label, segments = 36, className }: { value: number; label: string; segments?: number; className?: string }) {
  const [v] = useTween([value], { ms: 1300, enter: 1700, delay: 250, ease: 'back' })
  const angle = (u: number) => ((-112 + u * 224) * Math.PI) / 180
  return (
    <svg viewBox="14 8 292 214" className={cn(SVG, className)} role="img" aria-label={`${Math.round(value)}% ${label}`}>
      <g style={glow('var(--c1)', 12)}>
        {Array.from({ length: segments }, (_, i) => {
          const u = i / segments
          const d = wedge(160, 150, 92, 132, angle(u) + 0.012, angle(u + 1 / segments) - 0.012)
          const on = Math.min(1, Math.max(0, (v / 100) * segments - i))
          return (
            <g key={i}>
              <path d={d} className="fill-g3 stroke-line" strokeWidth=".7" />
              {on > 0 && <path d={d} style={{ fill: ramp(u) }} opacity={on} />}
            </g>
          )
        })}
      </g>
      <path d={needle(160, 150, 87, 66, angle(v / 100), 0.13)} className="fill-fg stroke-fg" strokeWidth="3" strokeLinejoin="round" />
      <text x="160" y="172" textAnchor="middle" className="fill-fg text-[54px] font-medium tracking-[-2px] tabular-nums">{Math.round(v)}%</text>
      <text x="160" y="194" textAnchor="middle" className={SMALL}>{label}</text>
    </svg>
  )
}

/** Ruler with a pointer: one number against its scale. */
export function PointerScale({ label, value, max, format = String, className }: { label: string; value: number; max: number; format?: (v: number) => string; className?: string }) {
  const [v] = useTween([value], { delay: 500, ease: 'back' })
  const x = (v / max) * 300
  return (
    <div className={cn('grid grid-cols-[1fr_auto] gap-y-1.5 text-[13px] text-fg-2', className)}>
      <span>{label}</span>
      <b className="font-medium text-fg tabular-nums">{format(v)}</b>
      <svg viewBox="0 0 300 23" className={cn(SVG, 'col-span-2')} aria-hidden>
        {Array.from({ length: 51 }, (_, k) => (
          <rect key={k} x={k * 6 - 1} y="10" width="2" height={k % 10 ? 8 : 12} rx="1" style={{ fill: k * 6 <= x ? ramp(k / 50) : 'var(--tx3)', opacity: k * 6 <= x ? 1 : 0.4 }} />
        ))}
        <path d={`M${f(x)} 9l-5.5-8h11z`} className="fill-fg stroke-fg" strokeLinejoin="round" />
      </svg>
    </div>
  )
}

/** Glowing line with area, against a dashed line from before. Both lists need the same length. */
export function GlowLine({ values, compare, labels, label, className }: { values: number[]; compare?: number[]; labels?: string[]; label: string; className?: string }) {
  const id = useId()
  const [p] = useTween([1], { enter: 1900, delay: 350 })
  const last = values.length - 1
  const top = Math.max(...values, ...(compare ?? [])) * 1.08
  const X = (i: number) => 10 + (i / last) * 560
  const Y = (v: number) => 150 - (v / top) * 132
  const points = (list: number[], k = 1) => list.map((v, i): Pt => [X(i), Y(v * k)])
  const line = points(values, Math.min(1, 0.2 + p * 0.8))
  const d = smooth(line)
  const [ex, ey] = line[last]
  return (
    <svg viewBox="0 0 590 178" className={cn(SVG, className)} role="img" aria-label={label}>
      <defs>
        <linearGradient id={`${id}s`} gradientUnits="userSpaceOnUse" x1="10" x2="570" y1="0" y2="0">
          <stop stopColor="var(--c2)" /><stop offset=".5" stopColor="var(--c1)" /><stop offset="1" stopColor="var(--c3)" />
        </linearGradient>
        <linearGradient id={`${id}a`} x1="0" x2="0" y1="0" y2="1">
          <stop stopColor="var(--c1)" stopOpacity=".5" /><stop offset="1" stopColor="var(--c1)" stopOpacity="0" />
        </linearGradient>
        <filter id={`${id}g`} filterUnits="userSpaceOnUse" x="-20" y="-40" width="630" height="240">
          <feGaussianBlur stdDeviation="5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
        <clipPath id={`${id}c`}><rect x="0" y="-30" width={f(580 * p)} height="240" /></clipPath>
      </defs>
      {[1, 2, 3].map((i) => <line key={i} x1="0" x2="590" y1={150 - i * 44} y2={150 - i * 44} className="stroke-line" />)}
      {compare && <path d={smooth(points(compare))} fill="none" className="stroke-fg-3" strokeWidth="1.6" strokeDasharray="5 5" />}
      <g clipPath={`url(#${id}c)`}>
        <path d={`${d}L${f(ex)} 152L10 152Z`} fill={`url(#${id}a)`} />
        <path d={d} fill="none" stroke={`url(#${id}s)`} strokeWidth="3.5" strokeLinecap="round" filter={`url(#${id}g)`} />
      </g>
      <g opacity={f(Math.max(0, p * 5 - 4))}>
        <circle cx={ex} cy={ey} r="13" style={{ fill: 'var(--c3)' }} opacity=".25" />
        <circle cx={ex} cy={ey} r="6" className="fill-fg" />
      </g>
      {labels?.map((t, i) => (
        <text key={t} x={10 + (i / (labels.length - 1)) * 560} y="174" textAnchor={i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle'} className={AXIS}>{t}</text>
      ))}
    </svg>
  )
}

/** Rounded bars in their tracks. The last one is the strongest. Uses the text color, so it fits a solid card. */
export function PillBars({ values, max, label, className }: { values: number[]; max: number; label: string; className?: string }) {
  const c = useTween(values, { enter: 1300, delay: 500, ease: 'back' })
  return (
    <svg viewBox={`0 0 ${values.length * 30} 66`} className={cn(SVG, className)} role="img" aria-label={label}>
      {values.map((_, i) => {
        const h = Math.min(60, Math.max(20, ((c[i] ?? 0) / max) * 60))
        return (
          <g key={i}>
            <rect x={i * 30 + 5} y="4" width="20" height="60" rx="10" className="fill-g3" />
            <rect x={i * 30 + 5} y={f(64 - h)} width="20" height={f(h)} rx="10" className="fill-fg" opacity={i === values.length - 1 ? 1 : 0.55} />
          </g>
        )
      })}
    </svg>
  )
}

/** The day as a clock: 24 values, midnight on top. */
export function ClockChart({ values, hour, onHourChange, label, className }: { values: number[]; hour: number; onHourChange: (hour: number) => void; label: string; className?: string }) {
  const id = useId()
  const c = useTween(values, { enter: 1700, delay: 550 })
  const [turn] = useTween([((hour + 0.5) / 24) * TAU], { ms: 600, enter: 1700, delay: 550, ease: 'back' })
  const top = Math.max(...values)
  const name = `${hour % 12 || 12} ${hour < 12 ? 'am' : 'pm'}`
  return (
    <svg viewBox="0 0 260 260" className={cn(SVG, 'rounded-3xl', className)} {...picker(24, hour, onHourChange)} aria-label={label} aria-valuetext={`${name}: ${values[hour]}`}>
      <defs>
        <radialGradient id={id} gradientUnits="userSpaceOnUse" cx="130" cy="130" r="122">
          <stop offset=".4" stopColor="var(--c2)" /><stop offset=".75" stopColor="var(--c1)" /><stop offset="1" stopColor="var(--c3)" />
        </radialGradient>
      </defs>
      {values.map((_, i) => {
        const a0 = (i / 24) * TAU + 0.028, a1 = ((i + 1) / 24) * TAU - 0.028
        return (
          <g key={i} data-k={i} className="cursor-pointer">
            <path d={wedge(130, 130, 50, 122, a0, a1)} className="fill-g3" opacity=".6" />
            <path d={wedge(130, 130, 50, 50 + ((c[i] ?? 0) / top) * 72, a0, a1)} fill={`url(#${id})`} opacity={i === hour ? 1 : 0.5} style={i === hour ? glow('var(--c1)', 9, 0, 90) : undefined} />
          </g>
        )
      })}
      <path d={needle(130, 130, 46, 35, turn, 0.2)} className="fill-fg stroke-fg" strokeWidth="2" strokeLinejoin="round" />
      <text x="130" y="135" textAnchor="middle" className="fill-fg text-[28px] font-medium tabular-nums">{values[hour]}</text>
      <text x="130" y="151" textAnchor="middle" className={SMALL}>{name}</text>
    </svg>
  )
}

export type ChartItem = { label: string; value: number; color?: string }

/** One ring per goal, from 0 to 100, with the numbers beside them. */
export function RingChart({ items, className }: { items: ChartItem[]; className?: string }) {
  const c = useTween(items.map((i) => i.value), { enter: 1700, delay: 650 })
  const arc = (r: number, part: number) => {
    const a = Math.max(0.01, Math.min(0.999, part)) * TAU
    return `M${at(110, 110, r, 0)}A${r} ${r} 0 ${a > Math.PI ? 1 : 0} 1 ${at(110, 110, r, a)}`
  }
  return (
    <div className={cn('grid grid-cols-[1.25fr_1fr] items-center gap-4', className)}>
      <svg viewBox="0 0 220 220" className={cn(SVG, 'max-h-[210px]')} aria-hidden>
        {items.map((it, i) => {
          const r = 98 - i * 25, color = it.color ?? CHART_COLORS[i % 4]
          return (
            <g key={it.label} fill="none" strokeWidth="18" strokeLinecap="round">
              <path d={arc(r, 0.999)} className="stroke-g3" />
              <path d={arc(r, (c[i] ?? 0) / 100)} style={{ stroke: color, ...glow(color, 6, 0, 40) }} />
            </g>
          )
        })}
      </svg>
      <ul className="grid gap-3 text-[13px] text-fg-2">
        {items.map((it, i) => (
          <li key={it.label}>
            <b className="block text-[21px] leading-tight font-medium tracking-tight text-fg tabular-nums">{Math.round(c[i] ?? 0)}%</b>
            <Dot color={it.color ?? CHART_COLORS[i % 4]} />{it.label}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Colored dot for legends. */
export function Dot({ color }: { color: string }) {
  return <span className="mr-1.5 inline-block size-[9px] rounded-full shadow-[inset_0_1px_1px_rgb(255_255_255/.6)]" style={{ background: color }} aria-hidden />
}

const Hatch = ({ id }: { id: string }) => (
  <pattern id={id} width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="9" style={{ fill: over('var(--c1)') }} opacity=".28" /></pattern>
)
const Solid = ({ id }: { id: string }) => (
  <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
    <stop stopColor="color-mix(in oklab, var(--c1) 80%, white)" /><stop offset="1" stopColor="color-mix(in oklab, var(--c1) 88%, black)" />
  </linearGradient>
)

/** Glass bars. The selected one is solid and hatched, and carries its value. `step` is the distance between the lines of the scale. */
export function GlassBars({ data, step, format = String, selected, onSelect, label, className }: { data: { label: string; value: number }[]; step: number; format?: (v: number) => string; selected: number; onSelect: (i: number) => void; label: string; className?: string }) {
  const id = useId()
  const n = data.length, max = step * 3.6
  const sel = Math.min(selected, n - 1)
  const c = useTween(data.map((d) => d.value / max), { ms: 800, delay: 400, ease: 'back' })
  const [tipX, tipY] = useTween([sel, data[sel].value / max], { ms: 450, delay: 400, ease: 'back' })
  const bw = Math.min(50, (560 / n) * 0.62)
  const X = (i: number) => 66 + ((i + 0.5) * 560) / n
  const Y = (h: number) => 186 - h * 158
  const bx = Math.min(580, Math.max(90, X(tipX))), by = Y(tipY) - 14
  return (
    <svg viewBox="0 -24 640 238" className={cn(SVG, 'rounded-2xl', className)} {...picker(n, sel, onSelect)} aria-label={label} aria-valuetext={`${data[sel].label}: ${format(data[sel].value)}`}>
      <defs>
        <Solid id={`${id}1`} /><Hatch id={`${id}h`} />
        <linearGradient id={`${id}0`} x1="0" x2="0" y1="0" y2="1"><stop stopColor="var(--c1)" stopOpacity=".42" /><stop offset="1" stopColor="var(--c1)" stopOpacity=".16" /></linearGradient>
        <linearGradient id={`${id}s`}><stop stopColor="white" stopOpacity=".5" /><stop offset=".35" stopColor="white" stopOpacity=".05" /><stop offset="1" stopColor="white" stopOpacity="0" /></linearGradient>
      </defs>
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <line x1="52" x2="626" y1={f(Y((i * step) / max))} y2={f(Y((i * step) / max))} className="stroke-line" />
          <text x="40" y={f(Y((i * step) / max) + 4)} textAnchor="end" className={AXIS}>{i ? format(i * step) : 0}</text>
        </g>
      ))}
      {data.map((d, i) => {
        const on = i === sel, x = X(i) - bw / 2, hh = Math.max(0.02, c[i] ?? 0) * 158, r = Math.min(13, hh / 2, bw / 2)
        const shape = `M${f(x)} 186V${f(186 - hh + r)}q0 -${f(r)} ${f(r)} -${f(r)}h${f(bw - 2 * r)}q${f(r)} 0 ${f(r)} ${f(r)}V186Z`
        return (
          <g key={d.label} data-k={i} className="cursor-pointer">
            <rect x={f(x - 8)} y="10" width={f(bw + 16)} height="200" fill="transparent" />
            <path d={shape} fill={`url(#${id}${on ? 1 : 0})`} style={on ? glow('var(--c1)', 12, 10, 40) : { stroke: 'rgb(255 255 255 / .45)' }} />
            {on && <path d={shape} fill={`url(#${id}h)`} />}
            <path d={shape} fill={`url(#${id}s)`} opacity={on ? 0.5 : 0.8} />
            <text x={f(X(i))} y="207" textAnchor="middle" className={cn('text-[12.5px] max-sm:text-[20px]', on ? 'fill-fg font-semibold' : 'fill-fg-3')}>{d.label}</text>
          </g>
        )
      })}
      <g className="pointer-events-none drop-shadow-lg">
        <rect x={f(bx - 44)} y={f(by - 31)} width="88" height="33" rx="13" className="fill-pop" />
        <path d={`M${f(X(tipX) - 6)} ${f(by + 1)}h12l-6 7z`} className="fill-pop" />
        <text x={f(bx)} y={f(by - 9)} textAnchor="middle" className="fill-fg text-[15px] font-semibold tabular-nums max-sm:text-[22px]">{format(data[sel].value)}</text>
      </g>
    </svg>
  )
}

/** Pie whose selected slice steps out. `items` are percentages; the list beside it selects too. */
export function PieChart({ items, selected, onSelect, label, className }: { items: ChartItem[]; selected: number; onSelect: (i: number) => void; label: string; className?: string }) {
  const id = useId()
  const total = items.reduce((s, i) => s + i.value, 0) || 1
  const out = useTween(items.map((_, i) => (i === selected ? 1 : 0)), { enter: 1500, delay: 500, ease: 'back' })
  const [open] = useTween([1], { enter: 1500, delay: 500 })
  const part = items.map((it) => (it.value / total) * TAU * open)
  const color = (i: number) => items[i].color ?? CHART_COLORS[i % 4]
  return (
    <div className={cn('grid grid-cols-1 items-center gap-3.5 min-[420px]:grid-cols-[1.1fr_1fr]', className)}>
      <svg viewBox="0 0 240 240" className={cn(SVG, 'max-h-[236px]')} aria-hidden>
        <defs>
          <radialGradient id={id} cx=".3" cy=".2" r=".9"><stop stopColor="white" stopOpacity=".5" /><stop offset=".5" stopColor="white" stopOpacity=".04" /><stop offset="1" stopColor="black" stopOpacity=".14" /></radialGradient>
        </defs>
        {items.map((it, i) => {
          const a = part.slice(0, i).reduce((s, v) => s + v, -0.35), k = out[i] ?? 0
          const [dx, dy] = polar(0, 0, 13 * k, a + part[i] / 2), [lx, ly] = polar(120, 120, 66, a + part[i] / 2)
          const d = wedge(120, 120, 0, 100 + 6 * k, a, a + part[i])
          return (
            <g key={it.label} transform={`translate(${f(dx)} ${f(dy)})`} style={glow(color(i), 7 + 6 * Math.max(0, k), 5 + 7 * k, 33)} onClick={() => onSelect(i)} className="cursor-pointer">
              <path d={d} style={{ fill: color(i), stroke: 'rgb(255 255 255 / .9)' }} strokeWidth="3.5" strokeLinejoin="round" />
              <path d={d} fill={`url(#${id})`} />
              <text x={f(lx)} y={f(ly + 6)} textAnchor="middle" className={cn('font-semibold', i === selected ? 'text-[20px]' : 'text-[15px]')} style={{ fill: over(color(i)) }} opacity={open}>{it.value}%</text>
            </g>
          )
        })}
      </svg>
      <div role="group" aria-label={label}>
        {items.map((it, i) => (
          <button key={it.label} type="button" aria-pressed={i === selected} onClick={() => onSelect(i)} className={cn('flex min-h-11 w-full items-center rounded-[13px] px-2.5 text-left text-[13.5px] text-fg-2 transition-colors md:min-h-9', i === selected ? 'bg-g2 shadow-[inset_0_0_0_1px_var(--line)]' : 'hover:bg-g2')}>
            <Dot color={color(i)} />{it.label}<b className="ml-auto font-medium text-fg tabular-nums">{it.value}%</b>
          </button>
        ))}
      </div>
    </div>
  )
}

/** Five or more measures, from 0 to 100, now and before. */
export function RadarChart({ axes, values, compare, label, className }: { axes: string[]; values: number[]; compare?: number[]; label: string; className?: string }) {
  const c = useTween(values, { delay: 650, ease: 'back' })
  const angle = (i: number) => (i / axes.length) * TAU
  const shape = (list: number[]) => 'M' + list.map((v, i) => at(170, 122, v * 0.98, angle(i))).join('L') + 'Z'
  return (
    <svg viewBox="16 4 312 214" className={cn(SVG, className)} role="img" aria-label={`${label}: ${axes.map((a, i) => `${a} ${values[i]}`).join(', ')}`}>
      {[33, 66, 100].map((g) => <path key={g} d={shape(axes.map(() => g))} className="fill-g2 stroke-line" fillOpacity=".5" />)}
      {axes.map((name, i) => {
        const [x, y] = polar(170, 122, 112, angle(i)), side = Math.sin(angle(i))
        return <text key={name} x={f(x)} y={f(y + (i === 0 ? 2 : 5))} textAnchor={Math.abs(side) < 0.01 ? 'middle' : side > 0 ? 'start' : 'end'} className="fill-fg-2 text-[13px]">{name}</text>
      })}
      {compare && <path d={shape(compare)} fill="none" className="stroke-fg-3" strokeWidth="1.6" strokeDasharray="5 5" />}
      <path d={shape(c)} strokeWidth="3" strokeLinejoin="round" style={{ fill: 'var(--c1)', fillOpacity: 0.26, stroke: 'var(--c1)', ...glow('var(--c1)', 10, 8, 30) }} />
      {c.map((v, i) => {
        const [x, y] = polar(170, 122, v * 0.98, angle(i))
        return <circle key={i} cx={f(x)} cy={f(y)} r="5" strokeWidth="3" style={{ fill: 'white', stroke: 'var(--c1)' }} />
      })}
    </svg>
  )
}

export type Bubble = { label: string; x: number; y: number; size: number; color?: string }

/** Bubbles over two scales. `size` is the radius, from 10 to 40. With `line`, a dashed line marks where y equals x. */
export function BubbleChart({ items, xTicks, yTicks, format = String, line, label, className }: { items: Bubble[]; xTicks: number[]; yTicks: number[]; format?: (v: number) => string; line?: string; label: string; className?: string }) {
  const id = useId()
  const c = useTween(items.map((b) => b.size), { enter: 1400, delay: 750, ease: 'back' })
  const mx = Math.max(...xTicks) * 1.08, my = Math.max(...yTicks) * 1.3
  const X = (v: number) => 44 + (v / mx) * 560
  const Y = (v: number) => 190 - (v / my) * 184
  return (
    <svg viewBox="0 -8 620 222" className={cn(SVG, className)} role="img" aria-label={`${label}: ${items.map((b) => `${b.label}, ${format(b.x)} to ${format(b.y)}`).join('; ')}`}>
      <defs>
        <radialGradient id={id} cx=".3" cy=".2" r=".9"><stop stopColor="white" stopOpacity=".5" /><stop offset=".5" stopColor="white" stopOpacity=".04" /><stop offset="1" stopColor="black" stopOpacity=".14" /></radialGradient>
      </defs>
      {yTicks.map((v) => (
        <g key={v}><line x1="44" x2="604" y1={f(Y(v))} y2={f(Y(v))} className="stroke-line" /><text x="34" y={f(Y(v) + 4)} textAnchor="end" className={AXIS}>{v ? format(v) : 0}</text></g>
      ))}
      {xTicks.map((v) => <text key={v} x={f(X(v))} y="208" textAnchor="middle" className={AXIS}>{format(v)}</text>)}
      {line && <><line x1="44" y1="190" x2={f(X(mx))} y2={f(Y(mx))} className="stroke-fg-3" strokeWidth="1.5" strokeDasharray="5 5" /><text x={f(X(mx) - 2)} y={f(Y(mx) + 30)} textAnchor="end" className={AXIS}>{line}</text></>}
      {items.map((b, i) => {
        const r = Math.max(0, c[i] ?? 0), color = b.color ?? 'var(--c1)'
        return (
          <g key={b.label}>
            <g style={glow(color, 9, 8, 28)}>
              <circle cx={f(X(b.x))} cy={f(Y(b.y))} r={f(r)} style={{ fill: color }} fillOpacity=".86" />
              <circle cx={f(X(b.x))} cy={f(Y(b.y))} r={f(r)} fill={`url(#${id})`} stroke="white" strokeOpacity=".8" strokeWidth="1.5" />
            </g>
            <text x={f(X(b.x) + r + 7)} y={f(Y(b.y) + 4)} className="fill-fg-2 text-[13px] max-sm:text-[20px]">{b.label}</text>
          </g>
        )
      })}
    </svg>
  )
}

/** Hatched progress bar, from 0 to 1. */
export function HatchBar({ value, label, className }: { value: number; label: string; className?: string }) {
  const id = useId()
  const [v] = useTween([value], { enter: 1400, delay: 300 })
  const w = Math.max(24, 150 * v)
  return (
    <svg viewBox="0 0 150 34" className={cn(SVG, className)} role="img" aria-label={label}>
      <defs><Solid id={`${id}1`} /><Hatch id={`${id}h`} /></defs>
      <rect y="5" width="150" height="24" rx="12" className="fill-g3" />
      <rect y="5" width={f(w)} height="24" rx="12" fill={`url(#${id}1)`} />
      <rect y="5" width={f(w)} height="24" rx="12" fill={`url(#${id}h)`} />
    </svg>
  )
}

/** Tiny line with a dot at the end, to sit beside a number. */
export function Sparkline({ values, label, className }: { values: number[]; label: string; className?: string }) {
  const [p] = useTween([1], { enter: 1300, delay: 400, ease: 'back' })
  const top = Math.max(...values)
  const line = values.map((v, i): Pt => [4 + (i / (values.length - 1)) * 140, 32 - (v / top) * 27 * p])
  const [x, y] = line[line.length - 1]
  return (
    <svg viewBox="0 0 150 36" className={cn(SVG, className)} role="img" aria-label={label}>
      <path d={smooth(line)} fill="none" strokeWidth="3" strokeLinecap="round" style={{ stroke: 'var(--c1)' }} />
      <circle cx={f(x)} cy={f(y)} r="5" strokeWidth="2.5" style={{ fill: 'var(--c1)', stroke: 'white' }} />
    </svg>
  )
}
