import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { BRAND_LABEL, tierLabel, type CardIdentity, type CardIssuer } from '../card-id'
import { cn } from '../lib/cn'
import { PaymentCard } from './PaymentCard'
import { STAGE, createWalletEngine } from './walletEngine'
import './CardWallet.css'

/** Store only this: the full number is not part of the saved card. */
export type SavedCard = { id: string; last4: string; name: string; expiry: string; identity: CardIdentity }
export type DraftCard = { number: string; name: string; expiry: string; identity: CardIdentity }

const EMPTY: DraftCard = { number: '', name: '', expiry: '', identity: { brand: null, issuer: null, tier: '', level: 0, type: null, prepaid: false, business: false, matched: 0 } }

export const cardTitle = ({ issuer, brand }: CardIdentity) => issuer?.name ?? (brand ? BRAND_LABEL[brand] : 'Card')

/**
 * Leather wallet with the cards in its pocket.
 * - Clicking a card pulls it out and opens it (`openId`); Esc or another click puts it back.
 * - `draft` is the card being typed, resting above the pocket. When an item is added to `cards`,
 *   it goes down from there into the wallet. When an item is removed, it flies away.
 */
export function CardWallet({ cards, openId, onOpenChange, selectedId, draft, logoFor, className, 'aria-label': label = 'Wallet' }: {
  cards: SavedCard[]
  openId: string | null
  onOpenChange: (id: string | null) => void
  /** Card in use. */
  selectedId?: string | null
  draft?: DraftCard | null
  /** URL of a bank's logo. */
  logoFor?: (issuer: CardIssuer) => string | null | undefined
  className?: string
  'aria-label'?: string
}) {
  const root = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const back = useRef<HTMLDivElement>(null)
  const pocket = useRef<HTMLDivElement>(null)
  const live = useRef<HTMLDivElement>(null)
  const engine = useRef<ReturnType<typeof createWalletEngine> | null>(null)

  // Removed cards stay on screen until they finish leaving.
  const [known, setKnown] = useState(cards)
  const [leaving, setLeaving] = useState<SavedCard[]>([])
  if (known !== cards) {
    const ids = new Set(cards.map((c) => c.id))
    setKnown(cards)
    setLeaving([...leaving.filter((c) => !ids.has(c.id)), ...known.filter((c) => !ids.has(c.id) && !leaving.some((l) => l.id === c.id))])
  }

  useLayoutEffect(() => {
    const e = createWalletEngine({
      draftEl: live.current!, leather: [back.current!, pocket.current!],
      onGone: (id) => setLeaving((all) => all.filter((c) => c.id !== id)),
    })
    engine.current = e
    return () => { e.destroy(); engine.current = null }
  }, [])

  const hasDraft = !!draft
  useLayoutEffect(() => {
    const els = new Map([...stage.current!.querySelectorAll<HTMLElement>('[data-card]')].map((el) => [el.dataset.card!, el]))
    engine.current?.sync(els, cards.map((c) => c.id), openId, hasDraft)
  }, [cards, openId, hasDraft])

  useLayoutEffect(() => {
    const el = root.current!
    const fit = () => {
      const scale = Math.min(1, el.clientWidth / STAGE.width)
      el.style.height = `${STAGE.height * scale}px`
      stage.current!.style.transform = `translateX(-50%) scale(${scale})`
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // On close, focus goes back to the card if the button that closed it left the screen.
  const wasOpen = useRef<string | null>(null)
  useEffect(() => {
    if (!openId && wasOpen.current && document.activeElement === document.body) {
      stage.current?.querySelector<HTMLElement>(`[data-card="${CSS.escape(wasOpen.current)}"]:not([inert])`)?.focus({ preventScroll: true })
    }
    wasOpen.current = openId
  }, [openId])

  const side = (e: PointerEvent) => {
    const r = stage.current!.getBoundingClientRect()
    return ((e.clientX - r.left) / r.width - 0.5) * 2
  }
  const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape' && openId) { e.stopPropagation(); onOpenChange(null) } }

  const selected = cards.find((c) => c.id === selectedId)
  const face = draft ?? EMPTY
  const logo = (c: CardIdentity) => (c.issuer ? logoFor?.(c.issuer) : null)

  return (
    <div ref={root} role="group" aria-label={label} onKeyDown={onKeyDown} className={cn('cw', className)}>
      <div ref={stage} className="cw-stage" style={{ width: STAGE.width, height: STAGE.height }}>
        <div ref={back} className="cw-back" />
        {[...cards, ...leaving].map((c) => {
          const gone = !cards.includes(c)
          const inUse = c.id === selectedId
          return (
            <button
              key={c.id}
              type="button"
              data-card={c.id}
              inert={gone}
              className="cw-card"
              aria-expanded={c.id === openId}
              aria-label={[cardTitle(c.identity), tierLabel(c.identity), c.identity.brand && c.identity.issuer && BRAND_LABEL[c.identity.brand], `ending in ${c.last4}`, inUse && 'in use'].filter(Boolean).join(', ')}
              onClick={() => onOpenChange(c.id === openId ? null : c.id)}
              onPointerEnter={(e) => { if (e.pointerType === 'mouse') engine.current?.hover(c.id, side(e)) }}
              onPointerMove={(e) => { if (e.pointerType === 'mouse') engine.current?.hover(c.id, side(e)) }}
              onPointerLeave={() => engine.current?.hover(null)}
              onFocus={(e) => { if (e.currentTarget.matches(':focus-visible')) engine.current?.hover(c.id) }}
              onBlur={() => engine.current?.hover(null)}
            >
              <PaymentCard stack={false} last4={c.last4} name={c.name} expiry={c.expiry} identity={c.identity} logo={logo(c.identity)} tag={inUse ? 'In use' : undefined} />
            </button>
          )
        })}
        <div ref={live} className="cw-card cw-draft">
          {/* The key resets the card when the previous one is stored, without replaying the dust. */}
          <PaymentCard key={cards.at(-1)?.id} stack={false} number={face.number} name={face.name} expiry={face.expiry} identity={face.identity} logo={logo(face.identity)} />
        </div>
        <div ref={pocket} className="cw-pocket">
          <svg viewBox="0 0 392 228" aria-hidden>
            <defs><linearGradient id="cw-leather" x2="0" y2="1"><stop className="cw-stop-1" /><stop className="cw-stop-2" offset="1" /></linearGradient></defs>
            <path className="cw-leather" fill="url(#cw-leather)" d="M0 14Q0 2 12 4Q196 52 380 4Q392 2 392 14V184Q392 228 348 228H44Q0 228 0 184Z" />
            <path className="cw-edge" d="M4 8Q8 4 14 5Q196 53 378 5Q384 4 388 8" />
            <path className="cw-stitch" d="M11 16Q196 64 381 16V182Q381 217 346 217H46Q11 217 11 182Z" />
          </svg>
          <p className="cw-text">
            <b>{cards.length === 0 ? 'Empty wallet' : cards.length === 1 ? '1 card' : `${cards.length} cards`}</b>
            <span>{selected ? `In use: ${cardTitle(selected.identity)} ${selected.last4}` : cards.length ? 'None in use' : 'Add your first card'}</span>
          </p>
        </div>
      </div>
    </div>
  )
}
