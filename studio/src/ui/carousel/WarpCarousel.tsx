import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '../lib/cn'
import { IconButton } from '../primitives/IconButton'
import { createWarpEngine, spacingFor, type CardPainter, type WarpEffect } from './warpEngine'

export type WarpItem = {
  id: string
  /** Read by screen readers: the face is only paint. */
  label: string
  paint: CardPainter
}
export type WarpLayout = { width: number; height: number; cardWidth: number; cardHeight: number }

type Api = { go: (step: number, thenSelect?: boolean) => void; down: (e: PointerEvent) => void; move: (e: PointerEvent) => void; up: (e: PointerEvent) => void }

const mod = (n: number, m: number) => ((n % m) + m) % m

/**
 * Infinite WebGL carousel. Drag, use the arrow keys, the buttons or click a side card.
 * `dust`: the side cards dissolve into particles. `fold`: they turn and bend with a chromatic edge.
 * Repaints the cards when the theme or `items` change: keep `items` stable (useMemo or a constant).
 */
export function WarpCarousel({ items, effect = 'dust', aspect = 0.75, cardWidth = 290, opened = false, hideCenter = false, onIndexChange, onSelect, onLayout, className, 'aria-label': ariaLabel }: {
  items: WarpItem[]
  effect?: WarpEffect
  /** Card width ÷ height. */
  aspect?: number
  /** Maximum width; on narrow screens the card takes up to 74% of the stage (62% if portrait). */
  cardWidth?: number
  /** Pushes the side cards away to make room for an open card on top. */
  opened?: boolean
  /** Hides the center card (when another element takes its place). */
  hideCenter?: boolean
  onIndexChange?: (index: number) => void
  /** Card click. If it is a side card, it comes to the center first. */
  onSelect?: (index: number) => void
  onLayout?: (l: WarpLayout) => void
  className?: string
  'aria-label': string
}) {
  const stage = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const api = useRef<Api | null>(null)
  const [index, setIndex] = useState(0)
  const [size, setSize] = useState({ w: cardWidth, h: cardWidth / aspect })
  const [failed, setFailed] = useState(false)
  const [generation, setGeneration] = useState(0)

  // Values read on every frame without recreating the engine.
  const live = useRef({ items, effect, opened, hideCenter, onIndexChange, onSelect, onLayout, wake: () => {}, repaint: () => {} })
  useEffect(() => {
    const l = live.current
    const repaint = l.items !== items
    Object.assign(l, { items, effect, opened, hideCenter, onIndexChange, onSelect, onLayout })
    if (repaint) l.repaint()
    l.wake()
  })

  useEffect(() => {
    const root = stage.current
    const cv = canvas.current
    if (!root || !cv) return
    const engine = createWarpEngine(cv)
    const l = live.current
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    const s = { pos: 0, vel: 0, target: 0, open: 0, sides: 1, shown: l.effect, select: false, visible: true, raf: 0, last: 0, cw: 1, ch: 1, w: 0 }
    const drag = { id: -1, x: 0, from: 0, moved: false, v: 0, lx: 0, lt: 0 }
    let alive = true

    const frame = (now: number) => {
      s.raf = 0
      const dt = Math.min(0.25, s.last ? (now - s.last) / 1000 : 0.016)
      s.last = now
      const instant = still.matches
      if (!drag.moved) {
        if (instant) { s.pos = s.target; s.vel = 0 }
        else {
          // Nearly critical spring: arrives fast and settles without wobbling.
          // Fixed steps: the timing is the same on slow machines.
          const steps = Math.ceil(dt / 0.008)
          for (let i = 0; i < steps; i++) {
            s.vel += ((s.target - s.pos) * 95 - s.vel * 18) * (dt / steps)
            s.pos += s.vel * (dt / steps)
          }
          if (Math.abs(s.target - s.pos) < 0.0006 && Math.abs(s.vel) < 0.004) { s.pos = s.target; s.vel = 0 }
        }
      }
      const openTo = l.opened ? 1 : 0
      s.open = instant ? openTo : s.open + (openTo - s.open) * (1 - Math.exp(-dt * 7))
      if (Math.abs(openTo - s.open) < 0.002) s.open = openTo
      // Effect switch: the side cards fade, the effect changes, they come back. The center one is the same in both.
      const swapping = s.shown !== l.effect
      s.sides = instant ? 1 : Math.min(1, Math.max(0, s.sides + (swapping ? -dt / 0.16 : dt / 0.35)))
      if (swapping && (instant || s.sides === 0)) s.shown = l.effect

      const n = l.items.length
      engine?.render({
        offsets: l.items.map((_, i) => mod(i - s.pos + n / 2, n) - n / 2),
        range: Math.min(3, n / 2), effect: s.shown, time: instant ? 0 : now / 1000, open: s.open, sides: s.sides, hideCenter: l.hideCenter,
      })
      if (s.select && Math.abs(s.target - s.pos) < 0.02) { s.select = false; l.onSelect?.(mod(Math.round(s.target), n)) }

      const busy = drag.moved || s.pos !== s.target || s.open !== openTo || s.sides < 1 || s.shown !== l.effect || s.select
      const drifting = s.shown === 'dust' && !instant && s.open < 1
      if (busy || (drifting && s.visible)) wake()
      else s.last = 0
    }
    const wake = () => { if (alive && !s.raf) s.raf = requestAnimationFrame(frame) }

    const settle = (target: number) => {
      s.target = target
      const i = mod(Math.round(target), l.items.length)
      setIndex(i)
      l.onIndexChange?.(i)
      wake()
    }
    const repaint = () => { if (s.w) { engine?.paint(l.items.map((it) => it.paint)); wake() } }
    const step = () => s.cw * spacingFor(s.shown, aspect, s.w / s.cw)

    api.current = {
      go(by, thenSelect = false) { s.select = thenSelect; settle(Math.round(s.target) + by) },
      down(e) {
        if (e.button !== 0 || l.opened) return
        Object.assign(drag, { id: e.pointerId, x: e.clientX, from: s.pos, moved: false, v: 0, lx: e.clientX, lt: e.timeStamp })
      },
      move(e) {
        if (e.pointerId !== drag.id) return
        const dx = e.clientX - drag.x
        if (!drag.moved && Math.abs(dx) > 6) { drag.moved = true; s.select = false; root.setPointerCapture(e.pointerId); root.dataset.dragging = 'true' }
        if (!drag.moved) return
        const dt = Math.max(1, e.timeStamp - drag.lt)
        drag.v = drag.v * 0.6 + (-(e.clientX - drag.lx) / step() / dt) * 1000 * 0.4
        drag.lx = e.clientX
        drag.lt = e.timeStamp
        s.pos = drag.from - dx / step()
        wake()
      },
      up(e) {
        if (e.pointerId !== drag.id) return
        drag.id = -1
        if (drag.moved) {
          drag.moved = false
          delete root.dataset.dragging
          const fling = e.timeStamp - drag.lt > 80 ? 0 : drag.v
          s.vel = fling
          settle(Math.round(s.pos + Math.max(-1.4, Math.min(1.4, fling * 0.2))))
        } else if (e.type === 'pointerup') {
          const r = root.getBoundingClientRect()
          const dx = e.clientX - r.left - r.width / 2
          const by = Math.abs(dx) <= s.cw / 2 ? 0 : Math.sign(dx) * Math.max(1, Math.round(Math.abs(dx) / step()))
          api.current?.go(by, !!l.onSelect)
        }
      },
    }
    l.wake = wake
    l.repaint = repaint

    const ro = new ResizeObserver(() => {
      const width = root.clientWidth
      if (!width || width === s.w) return
      s.w = width
      s.cw = Math.round(Math.min(cardWidth, width * (aspect > 1 ? 0.74 : 0.62)))
      s.ch = Math.round(s.cw / aspect)
      // Vertical slack for the dust and for the nearest edge of the fold.
      const height = Math.round(s.ch * 1.42)
      setSize({ w: s.cw, h: s.ch })
      engine?.resize({ width, height, cardWidth: s.cw, cardHeight: s.ch, dpr: Math.min(2, window.devicePixelRatio || 1) })
      l.onLayout?.({ width, height, cardWidth: s.cw, cardHeight: s.ch })
      repaint()
    })
    ro.observe(root)
    const io = new IntersectionObserver(([e]) => { s.visible = e.isIntersecting; if (s.visible) wake() })
    io.observe(root)
    const theme = new MutationObserver(repaint)
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tenant', 'data-mode', 'class'] })
    const font = getComputedStyle(root).fontFamily
    void Promise.all([400, 500, 700].map((w) => document.fonts.load(`${w} 20px ${font}`))).then(() => { if (alive) repaint() })

    const lost = (e: Event) => e.preventDefault()
    const restored = () => setGeneration((g) => g + 1)
    cv.addEventListener('webglcontextlost', lost)
    cv.addEventListener('webglcontextrestored', restored)
    const id = window.setTimeout(() => setFailed(!engine), 0)
    return () => {
      alive = false
      window.clearTimeout(id)
      cancelAnimationFrame(s.raf)
      ro.disconnect()
      io.disconnect()
      theme.disconnect()
      cv.removeEventListener('webglcontextlost', lost)
      cv.removeEventListener('webglcontextrestored', restored)
      l.wake = l.repaint = () => {}
      api.current = null
      engine?.destroy()
    }
  }, [aspect, cardWidth, generation])

  const onKeyDown = (e: KeyboardEvent) => {
    const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!by) return
    e.preventDefault()
    api.current?.go(by)
  }
  // Along the shortest path in the cycle.
  const jump = (i: number) => { const n = items.length; api.current?.go(mod(i - index + n / 2, n) - n / 2) }
  const current = items[index] ?? items[0]

  return (
    <div role="group" aria-roledescription="carousel" aria-label={ariaLabel} inert={opened} onKeyDown={onKeyDown} className={cn('min-w-0', className)}>
      <div
        ref={stage}
        onPointerDown={(e) => api.current?.down(e)}
        onPointerMove={(e) => api.current?.move(e)}
        onPointerUp={(e) => api.current?.up(e)}
        onPointerCancel={(e) => api.current?.up(e)}
        className="relative cursor-grab touch-pan-y select-none data-[dragging=true]:cursor-grabbing"
        style={{ height: Math.round(size.h * 1.42) }}
      >
        <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full [mask-image:linear-gradient(90deg,transparent,#000_7%,#000_93%,transparent)]" />
        {/* Real target for keyboard and screen readers, over the center card. The pointer is handled by the stage. */}
        <button
          type="button"
          aria-label={`${current.label}. ${index + 1} of ${items.length}${onSelect ? '. Open' : ''}`}
          onClick={(e) => { if (e.detail === 0) onSelect?.(index) }}
          className={cn('absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 cursor-[inherit] rounded-card text-center text-sm outline-offset-4', failed && 'border border-line bg-g2 px-4')}
          style={{ width: size.w, height: size.h }}
        >
          {failed && current.label}
        </button>
      </div>
      <div className={cn('mt-1 flex items-center justify-center gap-3 transition-opacity duration-300', opened && 'opacity-0')}>
        <IconButton round label="Previous" icon={<ChevronLeft className="size-4" />} onClick={() => api.current?.go(-1)} />
        <div className="flex items-center">
          {items.map((it, i) => (
            <button key={it.id} type="button" aria-label={`Go to ${it.label}`} aria-current={i === index || undefined} onClick={() => jump(i)} className="group grid h-11 min-w-6 place-items-center px-1 md:h-8">
              <span className={cn('block h-1.5 rounded-full transition-[width,background-color] duration-500 ease-[var(--ease-out-expo)]', i === index ? 'w-6 bg-accent' : 'w-1.5 bg-out group-hover:bg-fg-3')} />
            </button>
          ))}
        </div>
        <IconButton round label="Next" icon={<ChevronRight className="size-4" />} onClick={() => api.current?.go(1)} />
      </div>
      <p className="sr-only" aria-live="polite">{current.label}</p>
    </div>
  )
}
