'use client'

// Raised-by-month as stacked capsules: raised (crimson, solid), pledged (gold, hatched), forecast (dashed outline).
// Reproduces Dealwren's signature capsule chart in the BGOP palette, self-contained (no external theme tokens).
import { AnimatePresence, motion } from 'framer-motion'
import { useLayoutEffect, useMemo, useRef, useState } from 'react'

export type MonthBar = { key: string; label: string; closed: number; committed: number; bestCase: number; history?: boolean }

const EASE = [0.16, 1, 0.3, 1] as const
const FULL: Record<string, string> = { Jul: 'July', Aug: 'August', Sep: 'September', Oct: 'October', Nov: 'November', Dec: 'December' }
const short = (v: number) => (Math.abs(v) >= 999500 ? `$${(v / 1e6).toFixed(2).replace(/\.?0+$/, '')}M` : v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${Math.round(v)}`)
const money = (v: number) => `$${Math.round(v).toLocaleString('en-US')}`

function useSize() {
  const ref = useRef<HTMLDivElement>(null)
  const [s, setS] = useState({ width: 640, height: 300 })
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const set = (w: number, h: number) => setS((p) => (p.width === Math.round(w) && p.height === Math.round(h) ? p : { width: Math.round(w), height: Math.round(h) }))
    set(el.clientWidth, el.clientHeight)
    const ro = new ResizeObserver(([e]) => set(e.contentRect.width, e.contentRect.height))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return [ref, s] as const
}

export function MonthCapsules({ months, current = '2026-11', entering = true }: { months: MonthBar[]; current?: string; entering?: boolean }) {
  const [ref, { width: W, height: H }] = useSize()
  const [hover, setHover] = useState<string | null>(null)
  const sel = hover ?? current

  const padR = 52
  const padT = 18
  const padB = 44
  const plotW = W - padR
  const plotH = Math.max(80, H - padT - padB)
  const base = padT + plotH
  const slot = plotW / months.length
  const cw = Math.min(58, slot * 0.56)
  const GAP = 4

  const maxV = useMemo(() => {
    const m = Math.max(...months.map((x) => x.closed + x.committed + x.bestCase))
    const step = m > 800_000 ? 250_000 : 100_000
    return Math.ceil((m * 1.04) / step) * step
  }, [months])
  const ticks = useMemo(() => [1, 2, 3, 4].map((i) => (maxV / 4) * i), [maxV])
  const hOf = (v: number) => (v / maxV) * plotH

  const cols = months.map((m, i) => {
    const cx = slot * i + slot / 2
    const parts: { kind: 'history' | 'closed' | 'committed' | 'best'; v: number }[] = m.history
      ? [{ kind: 'history', v: m.closed }]
      : [
          { kind: 'closed', v: m.closed },
          { kind: 'committed', v: m.committed },
          { kind: 'best', v: m.bestCase },
        ]
    let y = base
    const segs = parts.map((p) => {
      const h = p.v > 0 ? Math.max(14, hOf(p.v) - GAP) : 0
      const seg = { ...p, y: y - h, h }
      if (h > 0) y = y - h - GAP
      return seg
    })
    return { m, cx, segs, top: y + GAP }
  })

  const selCol = cols.find((c) => c.m.key === sel) ?? cols[cols.length - 2]
  const bubbleW = selCol.m.history ? 130 : 196
  const bubbleH = selCol.m.history ? 50 : 60
  const above = selCol.top - bubbleH - 14 > -4
  const si = cols.indexOf(selCol)
  const leftTop = si > 0 ? cols[si - 1].top : Infinity
  const rightTop = si < cols.length - 1 ? cols[si + 1].top : Infinity
  const lean = rightTop >= leftTop ? selCol.cx - 30 : selCol.cx + 30 - bubbleW
  const side = selCol.cx + cw / 2 + 12 + bubbleW <= W ? selCol.cx + cw / 2 + 12 : selCol.cx - cw / 2 - 12 - bubbleW
  const bx = above ? Math.min(Math.max(lean, 0), plotW - bubbleW) : Math.max(0, side)
  const by = above ? selCol.top - bubbleH - 14 : Math.max(0, selCol.top)

  return (
    <div ref={ref} className="relative h-full w-full" onMouseLeave={() => setHover(null)}>
      <svg width={W} height={H} className="absolute inset-0 overflow-visible">
        <defs>
          <pattern id="dc-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="7" height="7" fill="rgba(230,166,46,0.14)" />
            <rect width="2.6" height="7" fill="#E6A62E" />
          </pattern>
        </defs>

        {ticks.map((t) => (
          <g key={t}>
            <line x1={0} x2={plotW} y1={base - hOf(t)} y2={base - hOf(t)} stroke="var(--line)" strokeDasharray="2 5" />
            <text x={W} y={base - hOf(t) + 4} textAnchor="end" className="tabular text-[11.5px]" fill="var(--tx3)">
              {short(t)}
            </text>
          </g>
        ))}
        <line x1={0} x2={plotW} y1={base + 0.5} y2={base + 0.5} stroke="var(--line)" />

        {cols.map((c, i) => {
          const isCur = c.m.key === current
          return (
            <g key={c.m.key}>
              <rect x={c.cx - slot / 2} y={0} width={slot} height={H} fill="transparent" onMouseEnter={() => setHover(c.m.key)} />
              {c.segs.map((s, j) =>
                s.h <= 0 ? null : (
                  <motion.rect
                    key={s.kind}
                    className="pointer-events-none"
                    x={c.cx - cw / 2}
                    width={cw}
                    rx={Math.min(cw / 2, s.h / 2)}
                    initial={entering ? { y: base, height: 0 } : false}
                    animate={{ y: s.y, height: s.h }}
                    transition={{ duration: entering ? 0.8 : 0.7, ease: EASE, delay: entering ? i * 0.06 + j * 0.08 : 0.18 + j * 0.05 }}
                    fill={s.kind === 'history' ? 'var(--line)' : s.kind === 'closed' ? 'var(--ac)' : s.kind === 'committed' ? 'url(#dc-hatch)' : 'transparent'}
                    stroke={s.kind === 'best' ? '#E6A62E' : 'none'}
                    strokeWidth={s.kind === 'best' ? 1.6 : 0}
                    strokeDasharray={s.kind === 'best' ? '4 3' : undefined}
                  />
                ),
              )}
              {c.segs.map((s) =>
                s.h >= 34 && (s.kind === 'closed' || s.kind === 'history') ? (
                  <motion.text
                    key={`t-${s.kind}`}
                    className="pointer-events-none tabular text-[11.5px] font-semibold"
                    x={c.cx}
                    textAnchor="middle"
                    initial={entering ? { opacity: 0, y: s.y + 20 } : false}
                    animate={{ opacity: 1, y: s.y + 20 }}
                    transition={{ duration: 0.5, ease: EASE, delay: entering ? 0.5 + i * 0.06 : 0.18 }}
                    fill={s.kind === 'closed' ? 'var(--acTx)' : 'var(--tx3)'}
                  >
                    {short(s.v)}
                  </motion.text>
                ) : null,
              )}
              <text x={c.cx} y={base + 26} textAnchor="middle" className={`text-[12.5px] ${isCur ? 'font-semibold' : ''}`} fill={isCur ? 'var(--tx)' : 'var(--tx3)'}>
                {c.m.label}
              </text>
            </g>
          )
        })}
      </svg>

      <AnimatePresence>
        <motion.div
          key="bubble"
          className="pointer-events-none absolute left-0 top-0 rounded-[14px] px-3 py-2 text-white shadow-pop"
          style={{ width: bubbleW, background: '#0b1226', border: '1px solid rgba(255,255,255,0.1)' }}
          initial={entering ? { opacity: 0, x: bx, y: by + 8 } : false}
          animate={{ opacity: 1, x: bx, y: by }}
          transition={{ duration: 0.36, ease: EASE, delay: entering ? 0.9 : 0 }}
        >
          <div className="flex items-center justify-between text-[11.5px] text-white/50">
            <span>{FULL[selCol.m.label] ?? selCol.m.label}</span>
            <span>{selCol.m.history ? 'last cycle' : selCol.m.key === current ? 'to date' : selCol.m.closed ? 'raised' : 'forecast'}</span>
          </div>
          {selCol.m.history ? (
            <div className="tabular mt-0.5 text-[15px] font-semibold">{money(selCol.m.closed)}</div>
          ) : (
            <>
              <div className="tabular mt-0.5 flex items-baseline gap-1.5">
                <span className="text-[15px] font-semibold">{money(selCol.m.closed)}</span>
                <span className="text-[11.5px] text-white/50">raised</span>
              </div>
              <div className="tabular mt-0.5 flex items-center gap-3 text-[11.5px] text-white/65">
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full" style={{ background: '#E6A62E' }} />
                  {short(selCol.m.committed)}
                </span>
                <span className="flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full border border-dashed" style={{ borderColor: '#E6A62E' }} />
                  {short(selCol.m.bestCase)}
                </span>
                <span className="text-white/40">pledged · forecast</span>
              </div>
            </>
          )}
          {above && <span className="absolute -bottom-[5px] h-2.5 w-2.5 rotate-45" style={{ left: Math.min(Math.max(selCol.cx - bx - 5, 14), bubbleW - 24), background: '#0b1226' }} />}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
