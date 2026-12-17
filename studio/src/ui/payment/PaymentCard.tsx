import { useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { Nfc } from 'lucide-react'
import { cn } from '../lib/cn'
import { BRAND_LABEL, cardGroups, cvvLength, detectBrand, isIdentified, onlyDigits, skinFor, tierLabel, type CardBrand, type CardIdentity } from '../card-id'
import { BrandMark } from './BrandMark'
import { sweepDust } from './sweepDust'
import './PaymentCard.css'

export type CardField = 'number' | 'name' | 'expiry' | 'cvv'
export type CardFinish = 'accent' | 'copper' | 'graphite' | 'sapphire' | 'plum'
export type CardState = 'idle' | 'processing' | 'success' | 'error'

/**
 * Card that mirrors the payment form.
 * - Each digit hops in and a frame slides to the focused field.
 * - CVV field focused (or `flipped`): flips and shows the back.
 * - `processing`: pulsing glow and glare. `success`: turns green and releases two rings. `error`: shakes.
 * - `identity` (from useCardIdentity): shows bank, logo and tier in the bank's color. The swap is swept by dust.
 * Decorative for screen readers: the data is already in the fields.
 */
export function PaymentCard({ number = '', name, expiry, cvv = '', focused = null, flipped = focused === 'cvv', finish, state = 'idle', tag, last4, identity, logo, brand: brandProp, stack = true, spin, picked, className }: {
  number?: string
  name: string
  expiry: string
  cvv?: string
  focused?: CardField | null
  flipped?: boolean
  /** No value: the identified bank's color or, without a bank, the workspace color. */
  finish?: CardFinish
  state?: CardState
  /** Badge next to the chip (e.g. workspace name). */
  tag?: string
  /** Saved card: shows only the end of the number. Provide `brand` too. */
  last4?: string
  brand?: CardBrand
  /** Bank, tier and network identified from the first digits. */
  identity?: CardIdentity
  /** URL of the bank's logo. Without it, the initial is shown. */
  logo?: string | null
  /** Fanned cards behind. */
  stack?: boolean
  /** Makes a full turn when switched on. */
  spin?: boolean
  /** Releases the rings when picked. */
  picked?: boolean
  className?: string
}) {
  const root = useRef<HTMLDivElement>(null)
  const front = useRef<HTMLDivElement>(null)
  const frame = useRef<HTMLSpanElement>(null)
  const brand = brandProp ?? identity?.brand ?? detectBrand(number)
  const known = identity && isIdentified(identity) ? identity : null
  const look: Look = {
    key: known ? [known.issuer?.id, known.tier, known.brand].join('|') : '',
    identity: known, logo, finish: finish ?? (known ? 'skin' : 'accent'), vars: known && !finish ? skinVars(known) : undefined,
  }
  // Keeps the previous look while the dust reveals the new one.
  const [shown, setShown] = useState(look)
  const [leaving, setLeaving] = useState<Look | null>(null)
  if (look.key !== shown.key || look.finish !== shown.finish) {
    setShown(look)
    if (look.key !== shown.key) setLeaving(matchMedia('(prefers-reduced-motion: reduce)').matches ? null : shown)
  }
  const groups = cardGroups(brand)
  // Saved card: the digits take the end.
  const skip = last4 ? groups.reduce((a, b) => a + b, 0) - last4.length : 0
  const digits = last4 ?? onlyDigits(number)

  useLayoutEffect(() => {
    const face = front.current
    if (!face) return
    const place = () => {
      const box = frame.current
      const el = focused && face.querySelector<HTMLElement>(`[data-area="${focused}"]`)
      if (!box) return
      if (!el) { box.style.opacity = '0'; return }
      const pad = face.clientWidth * 0.018
      box.style.opacity = '0.85'
      box.style.width = `${el.offsetWidth + pad * 2}px`
      box.style.height = `${el.offsetHeight + pad * 2}px`
      box.style.transform = `translate(${el.offsetLeft - pad}px, ${el.offsetTop - pad}px)`
    }
    place()
    const ro = new ResizeObserver(place)
    ro.observe(face)
    // The content moves down when the bank strip appears: the frame follows it.
    const body = face.querySelector('.pc-body')
    if (body) ro.observe(body)
    return () => ro.disconnect()
  }, [focused, name, expiry, brand])

  useLayoutEffect(() => {
    if (leaving && root.current) return sweepDust(root.current, () => setLeaving(null))
  }, [leaving])

  // The tilt follows the mouse. Written straight to the style: no render on every move.
  const tilt = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || state === 'processing') return
    const r = e.currentTarget.getBoundingClientRect()
    root.current?.style.setProperty('--pc-ry', `${((e.clientX - r.left) / r.width - 0.5) * 14}deg`)
    root.current?.style.setProperty('--pc-rx', `${(0.5 - (e.clientY - r.top) / r.height) * 12}deg`)
  }
  const untilt = () => {
    root.current?.style.removeProperty('--pc-ry')
    root.current?.style.removeProperty('--pc-rx')
  }

  const brandMark = identity ? <BrandMark brand={brand} /> : <span className="text-[6cqw] leading-none font-bold italic">{brand ? BRAND_LABEL[brand] : ''}</span>

  return (
    <div ref={root} className={cn('pc', className)} data-finish={look.finish} data-known={!!known} style={look.vars} data-state={state} data-picked={picked} aria-hidden onPointerMove={tilt} onPointerLeave={untilt}>
      {stack && <><div className="pc-behind" /><div className="pc-behind" /></>}
      <span className="pc-ring" />
      <span className="pc-ring" />
      <span className="pc-glow" />
      <div className="pc-tilt">
        <div className="pc-flip" data-flipped={flipped} data-spin={spin}>
          <div ref={front} className="pc-face">
            {leaving && <span data-sweep="out" data-finish={leaving.finish} style={leaving.vars} className="pc-plate" />}
            <span data-sweep="in" data-finish={look.finish} style={look.vars} className="pc-plate" />
            <span className="pc-ok" />
            <span className="pc-sheen" />
            {leaving && <Head look={leaving} sweep="out" />}
            <Head look={look} sweep="in" />
            <span className="pc-brand">{brandMark}</span>
            <i className="pc-star top-[30%] right-[19%]" />
            <i className="pc-star top-[22%] right-[10%] scale-50 [animation-delay:.9s]" />
            {/* No position here: areas measure their distance to .pc-face. */}
            <div className="pc-body [&>*]:z-10">
              <div className="flex items-center gap-[2.4cqw]">
                <span className="pc-chip" />
                <Nfc className="size-[5.5cqw]" />
                {tag && <span className="rounded-full bg-white/90 px-[2.6cqw] py-[.8cqw] text-[3.1cqw] font-medium text-black">{tag}</span>}
              </div>
              <div data-area="number" className="flex w-fit gap-[3cqw] text-[6.9cqw] leading-none font-medium tabular-nums">
                {groups.map((size, g) => {
                  const start = groups.slice(0, g).reduce((a, b) => a + b, 0)
                  return (
                    <span key={g} className="whitespace-nowrap">
                      {Array.from({ length: size }, (_, i) => {
                        const d = digits[start + i - skip]
                        return <span key={`${i}-${d ?? ''}`} className="pc-digit" data-on={d != null}>{d ?? '•'}</span>
                      })}
                    </span>
                  )
                })}
              </div>
              <div className="flex items-end justify-between gap-[4cqw]">
                <div data-area="name" className="min-w-0">
                  <span className="block text-[2.9cqw] leading-tight opacity-85">Cardholder</span>
                  <b className="block truncate text-[4.1cqw] leading-tight font-medium uppercase">{name || 'Name on card'}</b>
                </div>
                <div data-area="expiry" className="shrink-0">
                  <span className="block text-[2.9cqw] leading-tight opacity-85">Expiry</span>
                  <b className="block text-[4.1cqw] leading-tight font-medium tabular-nums">{expiry || 'MM/YY'}</b>
                </div>
              </div>
            </div>
            <span ref={frame} className="pc-frame" />
          </div>

          <div className="pc-face pc-back">
            <span className="pc-ok" />
            <div className="relative flex h-full flex-col">
              <span className="mt-[7cqw] h-[11cqw] bg-black/85" />
              <div className="mx-[6cqw] mt-[5cqw] flex h-[9.5cqw] items-center justify-between rounded-[1.4cqw] bg-white/90 pr-[1.6cqw] pl-[3cqw] text-black">
                <span className="truncate text-[4.4cqw] italic opacity-70">{name || 'Signature'}</span>
                <span className="grid h-[6.8cqw] min-w-[14cqw] place-items-center rounded-[1cqw] border border-black/60 bg-white px-[2cqw] text-[4.8cqw] font-semibold tracking-[.12em] tabular-nums">
                  {cvv.padEnd(cvvLength(brand), '•')}
                </span>
              </div>
              <p className="mx-[6cqw] mt-[3cqw] max-w-[60%] text-[2.9cqw] leading-snug opacity-85">The security code confirms the card is with you.</p>
              <span className="mt-auto self-end p-[6cqw]">{brandMark}</span>
            </div>
          </div>
        </div>
      </div>
      {leaving && <canvas className="pc-dust" />}
    </div>
  )
}

type Look = { key: string; identity: CardIdentity | null; logo?: string | null; finish: CardFinish | 'skin'; vars?: CSSProperties }

function skinVars(c: CardIdentity) {
  const s = skinFor(c)
  return { '--skin-a': s.from, '--skin-b': s.to, '--skin-fg': s.fg, '--skin-glow': s.glow, '--skin-foil': s.foil ?? 'transparent', '--skin-texture': s.texture } as CSSProperties
}

/** Bank strip at the top: it is what stays visible when the card is in the wallet. */
function Head({ look, sweep }: { look: Look; sweep: 'in' | 'out' }) {
  const c = look.identity
  return (
    <span data-sweep={sweep} data-finish={look.finish} style={look.vars} className="pc-head">
      {c && (
        <>
          {c.issuer && <CardLogo key={look.logo} src={look.logo} name={c.issuer.name} />}
          <b>{c.issuer?.name ?? 'Card'}</b>
          <i>{tierLabel(c)}</i>
        </>
      )}
    </span>
  )
}

function CardLogo({ src, name }: { src?: string | null; name: string }) {
  const [failed, setFailed] = useState(false)
  return src && !failed
    ? <span className="pc-logo"><img src={src} alt="" onError={() => setFailed(true)} /></span>
    : <span className="pc-logo pc-logo-none">{name[0]}</span>
}
