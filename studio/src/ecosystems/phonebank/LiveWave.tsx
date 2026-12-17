'use client'

import { useEffect, useRef } from 'react'

/**
 * Dual-lane live-call waveform (Phone Bank signature). Caller lane (slate-blue, top) and agent lane
 * (crimson, bottom) stream right→left with a live playhead. Self-contained Canvas 2D + rAF; pauses
 * off-screen. Reproduces Dialtone's two-voice LaneScope without the 3D engine.
 */
export function LiveWave({ height = 180 }: { height?: number }) {
  const wrap = useRef<HTMLDivElement>(null)
  const cvs = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const el = wrap.current
    const c = cvs.current
    if (!el || !c) return
    const ctx = c.getContext('2d')!
    let raf = 0
    let w = 0
    let h = 0
    let dpr = 1
    const N = 96
    const caller = new Float32Array(N)
    const agent = new Float32Array(N)
    let t = 0
    let playing = true

    const read = (v: string, fb: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || fb
    const resize = () => {
      w = el.clientWidth
      h = el.clientHeight
      dpr = Math.min(2, window.devicePixelRatio || 1)
      c.width = Math.round(w * dpr)
      c.height = Math.round(h * dpr)
      c.style.width = `${w}px`
      c.style.height = `${h}px`
    }

    // Two voices take turns speaking; energy is procedural (never a recording).
    const envelope = (phase: number, who: 0 | 1) => {
      const turn = Math.floor(phase / 3) % 2 // ~3s turns
      const speaking = turn === who
      const g = speaking ? 1 : 0.08
      return g
    }

    const frame = () => {
      t += 1 / 60
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, w, h)
      const ac = read('--ac', '#D7263D')
      const callerCol = '#7E8CB0'
      const mid = h / 2
      // scroll buffers
      for (let i = 0; i < N - 1; i++) {
        caller[i] = caller[i + 1]
        agent[i] = agent[i + 1]
      }
      const cg = envelope(t, 0)
      const ag = envelope(t, 1)
      const nz = (s: number) => (Math.sin(t * s) + Math.sin(t * s * 2.3 + 1) * 0.5 + (Math.random() - 0.5) * 0.9)
      caller[N - 1] = Math.abs(nz(9)) * cg
      agent[N - 1] = Math.abs(nz(11)) * ag
      const bw = w / N
      // caller lane (top)
      for (let i = 0; i < N; i++) {
        const x = i * bw
        const hc = Math.min(mid - 6, 6 + caller[i] * (mid - 14))
        const ha = Math.min(mid - 6, 6 + agent[i] * (mid - 14))
        const fade = 0.25 + 0.75 * (i / N)
        ctx.fillStyle = callerCol
        ctx.globalAlpha = fade
        ctx.fillRect(x + bw * 0.2, mid - 2 - hc, Math.max(1, bw * 0.55), hc)
        ctx.fillStyle = ac
        ctx.fillRect(x + bw * 0.2, mid + 2, Math.max(1, bw * 0.55), ha)
      }
      ctx.globalAlpha = 1
      // centre divider + playhead
      ctx.fillStyle = read('--line', 'rgba(255,255,255,0.12)')
      ctx.fillRect(0, mid - 0.5, w, 1)
      ctx.fillStyle = ac
      ctx.globalAlpha = 0.9
      ctx.fillRect(w - 2, 8, 2, h - 16)
      ctx.globalAlpha = 1
      if (playing) raf = requestAnimationFrame(frame)
    }

    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(el)
    const io = new IntersectionObserver(([e]) => {
      playing = e.isIntersecting
      if (playing) raf = requestAnimationFrame(frame)
      else cancelAnimationFrame(raf)
    })
    io.observe(el)
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
    }
  }, [])

  return (
    <div ref={wrap} className="relative w-full" style={{ height }}>
      <canvas ref={cvs} className="absolute inset-0 block" role="img" aria-label="Live call waveform: caller and agent" />
    </div>
  )
}
