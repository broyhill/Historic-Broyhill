import type { WalletCard, WarpItem } from '@/ui'

type Chart = 'waves' | 'bars' | 'pulse' | 'ridge' | 'sleep'
type Metric = { id: string; title: string; subtitle: string; value: string; unit: string; footer: string; chart: Chart; colors: [string, string, string] }

/** Each card has its own gradient: it is content, so it does not follow the theme. */
const METRICS: Metric[] = [
  { id: 'surf', title: 'Surf report', subtitle: 'North beach', value: '2.8', unit: 'm', footer: 'Period 14 s · Low tide 16:05', chart: 'waves', colors: ['#35a878', '#1f7d58', '#0b3324'] },
  { id: 'roast', title: 'Coffee roast', subtitle: 'Batch 27', value: '212', unit: '°C', footer: 'First crack at 3:40', chart: 'bars', colors: ['#4430d8', '#a85a86', '#bd5a1c'] },
  { id: 'cardio', title: 'Heart rate', subtitle: 'Morning run', value: '142', unit: 'bpm', footer: 'Zone 4 · 38 min', chart: 'pulse', colors: ['#cf2350', '#96133a', '#44000f'] },
  { id: 'tide', title: 'Tide window', subtitle: 'Harbor mouth', value: '27', unit: '°C', footer: 'Slack water 04:55', chart: 'waves', colors: ['#2f66ff', '#1d3fb8', '#071347'] },
  { id: 'trail', title: 'Ridge trail', subtitle: 'Windy Peak', value: '6.4', unit: 'km', footer: '480 m gain · 2 h 10', chart: 'ridge', colors: ['#d98a3d', '#a8552a', '#3d1a10'] },
  { id: 'sleep-quality', title: 'Sleep quality', subtitle: 'Thursday night', value: '7.5', unit: 'h', footer: 'Deep 1 h 52', chart: 'sleep', colors: ['#6f86c9', '#4a5796', '#1b2046'] },
]

// 1 unit = 1% of the card width.
function drawChart(c: CanvasRenderingContext2D, kind: Chart) {
  const L = 9, W = 82, Y = 92
  c.strokeStyle = c.fillStyle = 'rgba(255,255,255,.9)'
  c.lineWidth = 0.7
  c.lineJoin = c.lineCap = 'round'
  const line = (f: (t: number) => number, alpha = 1) => {
    c.globalAlpha = alpha
    c.beginPath()
    for (let i = 0; i <= 80; i++) c.lineTo(L + (W * i) / 80, Y - f(i / 80))
    c.stroke()
    c.globalAlpha = 1
  }
  if (kind === 'waves') { line((t) => Math.sin(t * 6.6 + 1) * 6); line((t) => Math.sin(t * 6.6 - 0.1) * 7, 0.4) }
  if (kind === 'pulse') {
    const pts = [[0, 0], [0.25, 0], [0.3, 3], [0.34, 0], [0.4, 17], [0.48, -14], [0.53, 2], [0.72, 1], [0.78, 6], [0.84, 0], [0.88, 2], [1, 2]]
    c.beginPath()
    pts.forEach(([t, v]) => c.lineTo(L + W * t, Y - v))
    c.stroke()
  }
  if (kind === 'bars') for (let i = 0; i < 30; i++) {
    const v = 25 * Math.exp(-(((i - 14.5) / 5.2) ** 2)) * (0.86 + 0.14 * Math.cos(i * 2.4)) + 0.6
    c.globalAlpha = 0.45 + Math.min(0.5, v / 40)
    c.fillRect(L + i * (W / 30), 102 - v, 1.25, v)
  }
  if (kind === 'sleep') for (let i = 0; i < 18; i++) {
    const v = 7 + 13 * Math.abs(Math.sin(i * 0.9) * Math.cos(i * 0.37))
    c.globalAlpha = 0.4 + v / 34
    c.beginPath()
    c.roundRect(L + i * (W / 18), 102 - v, 2.8, v, 1.4)
    c.fill()
  }
  if (kind === 'ridge') {
    const f = (t: number) => 14 * Math.exp(-(((t - 0.62) / 0.16) ** 2)) + 8 * Math.exp(-(((t - 0.25) / 0.12) ** 2)) + Math.sin(t * 30) * 0.8 - 5
    line(f)
    c.globalAlpha = 0.14
    c.beginPath()
    c.moveTo(L, 102)
    for (let i = 0; i <= 80; i++) c.lineTo(L + (W * i) / 80, Y - f(i / 80))
    c.lineTo(L + W, 102)
    c.fill()
  }
  c.globalAlpha = 1
}

export const METRIC_ITEMS: WarpItem[] = METRICS.map((m) => ({
  id: m.id,
  label: `${m.title}, ${m.subtitle}: ${m.value} ${m.unit}`,
  paint(c, w, h) {
    const H = (h / w) * 100
    const font = getComputedStyle(document.body).fontFamily
    c.save()
    c.scale(w / 100, w / 100)
    c.beginPath()
    c.roundRect(0, 0, 100, H, 6.5)
    c.clip()
    const bg = c.createLinearGradient(20, 0, 70, H)
    m.colors.forEach((x, i) => bg.addColorStop(i / 2, x))
    c.fillStyle = bg
    c.fillRect(0, 0, 100, H)
    const glow = c.createRadialGradient(78, 24, 0, 78, 24, 62)
    glow.addColorStop(0, 'rgba(255,255,255,.2)')
    glow.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = glow
    c.fillRect(0, 0, 100, H)
    c.fillStyle = '#fff'
    c.font = `600 5.6px ${font}`
    c.fillText(m.title, 9, 15)
    c.font = `400 5px ${font}`
    c.globalAlpha = 0.8
    c.fillText(m.subtitle, 9, 22)
    c.globalAlpha = 1
    c.font = `700 22px ${font}`
    c.fillText(m.value, 8, 64)
    const vw = c.measureText(m.value).width
    c.font = `500 7.5px ${font}`
    c.fillText(m.unit, 10.5 + vw, 55)
    drawChart(c, m.chart)
    c.fillStyle = '#fff'
    c.font = `500 4.6px ${font}`
    c.fillText(m.footer, 9, H - 9)
    c.restore()
  },
}))

export type WalletInfo = { limit: number; used: number; closes: string; recent: { label: string; when: string; value: number }[] }

export const WALLET: (WalletCard & WalletInfo)[] = [
  { id: 'corp', nickname: 'Corporate', last4: '4242', brand: 'visa', name: 'Helena Duarte', expiry: '08/28', finish: 'accent', tag: 'Company', limit: 40000, used: 12860, closes: 'Dec 28', recent: [{ label: 'CRM subscription', when: 'Today', value: 654 }, { label: 'Flights SFO–JFK', when: 'Yesterday', value: 1890 }] },
  { id: 'travel', nickname: 'Travel', last4: '8210', brand: 'mastercard', name: 'Helena Duarte', expiry: '03/29', finish: 'copper', tag: 'Black', limit: 25000, used: 19400, closes: 'Dec 20', recent: [{ label: 'Grand Harbor Hotel', when: '2 days ago', value: 2340 }, { label: 'Car rental', when: '3 days ago', value: 780 }] },
  { id: 'ads', nickname: 'Ads', last4: '1507', brand: 'elo', name: 'Helena Duarte', expiry: '11/27', finish: 'sapphire', tag: 'Virtual', limit: 15000, used: 6120, closes: 'Dec 15', recent: [{ label: 'Paid media', when: 'Today', value: 1200 }, { label: 'Stock photos', when: '5 days ago', value: 149 }] },
  { id: 'reserve', nickname: 'Reserve', last4: '0093', brand: 'visa', name: 'Helena Duarte', expiry: '06/30', finish: 'graphite', tag: 'Infinite', limit: 60000, used: 0, closes: 'Jan 5', recent: [] },
  { id: 'team', nickname: 'Team', last4: '6634', brand: 'mastercard', name: 'Helena Duarte', expiry: '01/29', finish: 'plum', tag: 'Additional', limit: 8000, used: 3475, closes: 'Dec 22', recent: [{ label: 'Team lunch', when: 'Yesterday', value: 412 }, { label: 'Office supplies', when: '4 days ago', value: 263 }] },
]
