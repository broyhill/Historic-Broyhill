import type { CardBrandId } from './brand'
import type { CardIdentity } from './identify'

/** Plastic colors. Approximations of the brands, not the official artwork. */
export type CardSkin = { from: string; to: string; fg: string; glow: string; /** Border trim. */ foil: string | null; /** Stripe intensity, 0 to 1. */ texture: number }

type Colors = [from: string, to: string, fg?: string]
const DARK = '#1a1a1a'
const ISSUER: Record<string, Colors> = {
  nubank: ['#8a1fd6', '#5b0b98'], inter: ['#c44f00', '#b34700'], c6: ['#4a4b4f', '#1d1e21'], itau: ['#c64e00', '#a33f00'], itaucbd: ['#1b7a43', '#0b5a2e'],
  bradesco: ['#d8123a', '#8c0b34'], bradescard: ['#c21f4a', '#6d1038'], santander: ['#e01010', '#a80000'], bb: ['#1c4fb8', '#0b2a78'], caixa: ['#1272c4', '#00427f'],
  btg: ['#12386b', '#071b3a'], xp: ['#33353a', '#0c0d0f'], picpay: ['#0b8740', '#076330'], mercadopago: ['#0a6fc2', '#084f91'], neon: ['#0a73a8', '#0a4fa8'],
  will: ['#ffd91a', '#f2b400', DARK], digio: ['#1c3c8c', '#0a1c4e'], porto: ['#1566e8', '#0a2f9c'], carrefour: ['#1c62c0', '#0c2f78'], sicoob: ['#0a6a67', '#00363a'],
  sicredi: ['#2f7d1b', '#1f6f12'], safra: ['#233a66', '#0d1932'], pan: ['#0070d1', '#0050a6'], original: ['#027d41', '#02602f'], pagbank: ['#0a7a4c', '#075c39'],
  bv: ['#2a5be0', '#142f9a'], bmg: ['#c94700', '#a83a00'], banrisul: ['#1d6fd0', '#0a3c86'], brb: ['#1a62c8', '#0a2f78'], credicard: ['#22409c', '#101f5c'],
  agibank: ['#1c6cf0', '#0a3aa8'], mercantil: ['#1d5cb8', '#0c2c66'], bnb: ['#c2203a', '#6e0c22'], alelo: ['#047a51', '#045c46'], ticket: ['#d92b20', '#9c120c'],
  pernambucanas: ['#1d55c4', '#0c2a78'], realize: ['#d02040', '#74102a'], midway: ['#2b2d33', '#0f1013'], genial: ['#1f63f0', '#0c2ea0'], '99pay': ['#ffd91a', '#f5b800', DARK],
  cloudwalk: ['#2c2d31', '#0d0e10'], stone: ['#0b7a41', '#04602f'], cora: ['#d81b4a', '#b00f42'], rendimento: ['#123c78', '#081c40'],
}
const BRAND: Partial<Record<CardBrandId, Colors>> = {
  visa: ['#23408f', '#0f1d52'], mastercard: ['#3d3f46', '#17181c'], elo: ['#2b2d33', '#0f1013'], amex: ['#1f689f', '#0f4676'], hipercard: ['#b8202c', '#6d0c16'],
  diners: ['#5a6b7c', '#26313d'], cabal: ['#15639c', '#093a60'],
}
const NEUTRAL: Colors = ['#39433e', '#1a211d']

const mix = (a: string, b: string, t: number) =>
  '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('')

/** Issuers with their own color: good candidates for a manual correction list. */
export const hasIssuerSkin = (id: string) => id in ISSUER

/** Bank (or network) color adjusted by tier: gold and platinum get a trim; signature is darker; black is black. */
export function skinFor(c: CardIdentity): CardSkin {
  const [from, to, fg = '#ffffff'] = (c.issuer && ISSUER[c.issuer.id]) || (c.brand && BRAND[c.brand]) || NEUTRAL
  const base = { from, to, fg, glow: mix(from, '#ffffff', 0.25), foil: null, texture: 0 }
  if (c.level === 4) return { ...base, from: mix(mix(from, '#3a3a44', 0.68), '#0d0d11', 0.72), to: '#08080b', fg: '#ffffff', foil: mix(from, '#ffffff', 0.35), texture: 0.035 }
  if (c.level === 3) return { ...base, from: mix(from, '#1a1d24', fg === DARK ? 0.62 : 0.45), to: mix(to, '#0a0c10', 0.55), fg: '#ffffff', foil: '#cfd6e0' }
  if (c.level === 2) return { ...base, foil: '#dfe5ec', texture: 0.05 }
  if (c.level === 1) return { ...base, foil: '#f1cf7a' }
  return base
}
