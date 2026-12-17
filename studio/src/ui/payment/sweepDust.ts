type Grain = { x: number; y: number; vx: number; vy: number; life: number; decay: number; size: number; color: string }
const SWEEP_MS = 720

/**
 * Swaps the card's plastic from left to right, with dust coming off the cut line.
 * Clips the [data-sweep] elements inside `card` and draws on .pc-dust. Returns how to stop.
 */
export function sweepDust(card: HTMLElement, onDone: () => void) {
  const canvas = card.querySelector<HTMLCanvasElement>('.pc-dust')
  const ctx = canvas?.getContext('2d')
  const incoming = [...card.querySelectorAll<HTMLElement>('[data-sweep="in"]')]
  const outgoing = [...card.querySelectorAll<HTMLElement>('[data-sweep="out"]')]
  const w = card.clientWidth
  const h = card.clientHeight
  const pad = w * 0.09
  const unit = w / 340
  const dpr = Math.min(2, devicePixelRatio || 1)
  if (canvas) { canvas.width = (w + pad * 2) * dpr; canvas.height = (h + pad * 2) * dpr }
  const colorOf = (el?: HTMLElement) => (el ? getComputedStyle(el).color : 'white')
  const palette = [colorOf(outgoing[0]), colorOf(outgoing[0]), colorOf(incoming[0]), 'white']

  const cut = (x: number) => {
    for (const el of incoming) el.style.clipPath = `inset(0 ${Math.max(0, w - x)}px 0 0)`
    for (const el of outgoing) el.style.clipPath = `inset(0 0 0 ${Math.max(0, x)}px)`
  }
  const reset = () => { for (const el of incoming) el.style.clipPath = '' }

  let grains: Grain[] = []
  let start = 0
  let last = 0
  let sweeping = true
  let raf = requestAnimationFrame(function frame(now) {
    start ||= now
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016
    last = now
    if (sweeping) {
      const u = Math.min(1, (now - start) / SWEEP_MS)
      const x = u * u * (3 - 2 * u) * (w + 24 * unit) - 12 * unit
      cut(x)
      // 1,600 grains per second, at any frame rate.
      for (let i = 0; i < 1600 * dt; i++) {
        grains.push({
          x: pad + x + Math.random() * 10 * unit, y: pad + Math.random() * h, vx: (60 + Math.random() * 190) * unit, vy: (Math.random() - 0.62) * 130 * unit,
          life: 1, decay: 1.3 + Math.random() * 1.5, size: (0.8 + Math.random() * 1.9) * unit, color: palette[(Math.random() * palette.length) | 0],
        })
      }
      if (u === 1) { sweeping = false; reset() }
    }
    if (ctx && canvas) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      grains = grains.filter((g) => (g.life -= g.decay * dt) > 0)
      for (const g of grains) {
        g.x += g.vx * dt
        g.y += g.vy * dt
        ctx.globalAlpha = g.life
        ctx.fillStyle = g.color
        ctx.fillRect(g.x, g.y, g.size, g.size)
      }
    }
    if (sweeping || grains.length) raf = requestAnimationFrame(frame)
    else onDone()
  })
  cut(-12 * unit)
  return () => { cancelAnimationFrame(raf); reset() }
}
