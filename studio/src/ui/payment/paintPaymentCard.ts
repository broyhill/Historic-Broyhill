import { BRAND_LABEL, cardGroups, type CardBrand } from '../card-id'
import type { CardFinish } from './PaymentCard'

export type PaintedCard = { last4: string; brand: CardBrand; name: string; expiry: string; finish: CardFinish; tag?: string }

/** Same path as the Nfc icon (lucide) used in PaymentCard. */
const NFC = 'M6 8.32a7.43 7.43 0 0 1 0 7.36M9.46 6.21a11.76 11.76 0 0 1 0 11.58M12.91 4.1a15.91 15.91 0 0 1 .01 15.8M16.37 2a20.16 20.16 0 0 1 0 20'

/** Reads the finish colors from the CSS: the workspace theme applies here too. */
function finishColors(finish: CardFinish) {
  const probe = document.createElement('span')
  probe.className = 'pc-swatch'
  probe.dataset.finish = finish
  probe.hidden = true
  document.body.append(probe)
  const read = (name: string) => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color }
  // No transition: otherwise it would read the previous color.
  probe.style.transition = 'none'
  const colors = { a: read('--pc-a'), b: read('--pc-b'), fg: read('--pc-fg'), font: getComputedStyle(document.body).fontFamily }
  probe.remove()
  return colors
}

/**
 * Front of PaymentCard drawn on canvas, with the same measurements as the CSS (1 unit = 1% of the width = 1cqw).
 * If you change the layout in PaymentCard.tsx, change it here too: one replaces the other in the same position.
 */
export function paintPaymentCard(ctx: CanvasRenderingContext2D, w: number, h: number, card: PaintedCard) {
  const { a, b, fg, font } = finishColors(card.finish)
  const H = (h / w) * 100
  const text = (t: string, x: number, y: number, size: number, weight: number, align: CanvasTextAlign = 'left', style = '') => {
    ctx.font = `${style} ${weight} ${size}px ${font}`
    ctx.textAlign = align
    ctx.fillText(t, x, y)
  }
  ctx.save()
  ctx.scale(w / 100, w / 100)
  ctx.beginPath()
  ctx.roundRect(0, 0, 100, H, 5.2)
  ctx.clip()
  // Same direction as linear-gradient(135deg) in a rectangle.
  const half = (100 + H) / 4
  const bg = ctx.createLinearGradient(50 - half, H / 2 - half, 50 + half, H / 2 + half)
  bg.addColorStop(0, a)
  bg.addColorStop(1, b)
  ctx.fillStyle = bg
  ctx.fillRect(0, 0, 100, H)
  ctx.strokeStyle = 'rgba(255,255,255,.2)'
  ctx.lineWidth = 0.6
  ctx.beginPath()
  ctx.roundRect(0.15, 0.15, 99.7, H - 0.3, 5.1)
  ctx.stroke()

  // Chip
  const gold = ctx.createLinearGradient(6, 6, 17, 14.2)
  gold.addColorStop(0, '#f7e1a0')
  gold.addColorStop(1, '#c9973a')
  ctx.fillStyle = gold
  ctx.beginPath()
  ctx.roundRect(6, 6, 11, 8.2, 1.6)
  ctx.fill()
  ctx.fillStyle = 'rgba(90,60,10,.45)'
  ctx.fillRect(9.5, 6, 0.25, 8.2)
  ctx.fillRect(13.25, 6, 0.25, 8.2)
  ctx.fillRect(6, 9.95, 11, 0.3)

  ctx.textBaseline = 'middle'
  ctx.strokeStyle = fg
  ctx.lineCap = 'round'
  ctx.save()
  ctx.translate(19.4, 7.35)
  ctx.scale(5.5 / 24, 5.5 / 24)
  ctx.lineWidth = 2
  ctx.stroke(new Path2D(NFC))
  ctx.restore()
  if (card.tag) {
    ctx.font = `500 3.1px ${font}`
    const tw = ctx.measureText(card.tag).width + 5.2
    ctx.fillStyle = 'rgba(255,255,255,.9)'
    ctx.beginPath()
    ctx.roundRect(27.3, 7, tw, 6.25, 3.1)
    ctx.fill()
    ctx.fillStyle = '#000'
    text(card.tag, 29.9, 10.25, 3.1, 500)
  }
  ctx.fillStyle = fg
  if (card.brand) text(BRAND_LABEL[card.brand], 94, 10.3, 6, 700, 'right', 'italic')

  // Number: only the last 4 digits
  const groups = cardGroups(card.brand)
  const total = groups.reduce((x, y) => x + y, 0)
  let x = 6
  let n = 0
  for (const size of groups) {
    for (let i = 0; i < size; i++, n++) {
      const d = card.last4[n - (total - card.last4.length)]
      ctx.globalAlpha = d ? 1 : 0.5
      text(d ?? '•', x + 2.2, H / 2 - 0.1, 6.9, 500, 'center')
      x += 6.9 * 0.64
    }
    x += 3
  }
  ctx.globalAlpha = 0.85
  text('Cardholder', 6, H - 13, 2.9, 400)
  ctx.font = `500 4.1px ${font}`
  const right = 94 - ctx.measureText(card.expiry).width
  text('Expiry', Math.min(right, 94 - 11), H - 13, 2.9, 400)
  ctx.globalAlpha = 1
  text(card.name.toUpperCase(), 6, H - 8.5, 4.1, 500)
  text(card.expiry, Math.min(right, 94 - 11), H - 8.5, 4.1, 500)
  ctx.restore()
}
