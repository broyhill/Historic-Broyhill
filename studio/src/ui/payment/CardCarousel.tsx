import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { ArrowLeft, Check } from 'lucide-react'
import { WarpCarousel, type WarpLayout } from '../carousel/WarpCarousel'
import type { WarpEffect } from '../carousel/warpEngine'
import { cn } from '../lib/cn'
import { Button } from '../primitives/Button'
import { BRAND_LABEL } from '../card-id'
import { PaymentCard } from './PaymentCard'
import { paintPaymentCard, type PaintedCard } from './paintPaymentCard'

export type WalletCard = PaintedCard & { id: string; nickname: string }

/** lift: the real card takes the painted one's place · open: opened with details · close: going back */
type Phase = 'browse' | 'lift' | 'open' | 'close'
const CLOSE_MS = 620

/**
 * Carousel wallet. Clicking a card brings it to the center and opens it: the others move away,
 * it makes a full turn, slides to the side and the details come in. "Use this card" selects it.
 */
export function CardCarousel({ cards, selectedId, onSelectedChange, effect = 'fold', renderDetails }: {
  cards: WalletCard[]
  selectedId: string | null
  onSelectedChange: (id: string) => void
  effect?: WarpEffect
  renderDetails?: (card: WalletCard) => ReactNode
}) {
  const [phase, setPhase] = useState<Phase>('browse')
  const [openId, setOpenId] = useState<string | null>(null)
  const [pickedNow, setPickedNow] = useState(false)
  const [layout, setLayout] = useState<WarpLayout | null>(null)
  const [panelHeight, setPanelHeight] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const title = useRef<HTMLHeadingElement>(null)

  const tagFor = useCallback((c: WalletCard) => (c.id === selectedId ? 'In use' : c.tag), [selectedId])
  const items = useMemo(
    () => cards.map((c) => ({
      id: c.id,
      label: `${c.nickname}, ${c.brand ? BRAND_LABEL[c.brand] : 'card'} ending in ${c.last4}${c.id === selectedId ? ', in use' : ''}`,
      paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => paintPaymentCard(ctx, w, h, { ...c, tag: tagFor(c) }),
    })),
    [cards, selectedId, tagFor],
  )
  const card = cards.find((c) => c.id === openId)
  const opened = phase === 'lift' || phase === 'open'

  // Two frames still over the painted one, so the swap is invisible; then it leaves.
  useEffect(() => {
    if (phase !== 'lift') return
    let id = requestAnimationFrame(() => { id = requestAnimationFrame(() => setPhase('open')) })
    return () => cancelAnimationFrame(id)
  }, [phase])
  useEffect(() => {
    if (phase === 'open') title.current?.focus({ preventScroll: true })
    if (phase !== 'close') return
    const id = window.setTimeout(() => {
      setPhase('browse')
      setOpenId(null)
      requestAnimationFrame(() => root.current?.querySelector<HTMLElement>('[aria-roledescription] button')?.focus({ preventScroll: true }))
    }, CLOSE_MS)
    return () => window.clearTimeout(id)
  }, [phase])
  useEffect(() => {
    const el = panel.current
    if (!el) return
    const ro = new ResizeObserver(() => setPanelHeight(el.offsetHeight))
    ro.observe(el)
    return () => ro.disconnect()
  }, [openId])

  const open = (i: number) => { if (phase === 'browse') { setPickedNow(false); setOpenId(cards[i].id); setPhase('lift') } }
  const close = () => setPhase((p) => (p === 'open' ? 'close' : p))
  const onKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape' && phase === 'open') { e.stopPropagation(); close() } }

  const wide = !!layout && layout.width >= 700
  const CONTROLS = 48
  const base = layout ? layout.height + CONTROLS : undefined
  const height = !layout || !base || phase !== 'open' ? base : wide ? Math.max(base, panelHeight) : Math.max(base, layout.cardHeight + 28 + panelHeight)
  // Offset of the open card from the center of the stage.
  const x = wide ? -layout.width * 0.25 : 0
  const scale = wide ? Math.min(1.2, (layout.width * 0.44) / layout.cardWidth) : 1
  const y = !layout || !height ? 0 : wide ? (height - layout.height) / 2 : -(layout.height - layout.cardHeight) / 2 + 4

  return (
    <div ref={root} onKeyDown={onKeyDown} className="relative transition-[height] duration-[650ms] ease-[var(--ease-out-expo)]" style={{ height }}>
      <WarpCarousel aria-label="Saved cards" items={items} effect={effect} aspect={1.586} cardWidth={360} opened={opened} hideCenter={phase !== 'browse'} onSelect={open} onLayout={setLayout} />

      {card && layout && (
        <>
          <div
            className="absolute left-1/2 z-10 transition-transform duration-[620ms] ease-[var(--ease-in-out)]"
            style={{
              width: layout.cardWidth, marginLeft: -layout.cardWidth / 2, top: (layout.height - layout.cardHeight) / 2,
              transform: phase === 'open' ? `translate(${x}px, ${y}px) scale(${scale})` : undefined,
            }}
          >
            <PaymentCard {...card} tag={tagFor(card)} stack={false} spin={phase === 'open'} picked={pickedNow} />
          </div>

          <div
            className={cn('absolute z-10 transition-[opacity,transform,filter] duration-500 ease-[var(--ease-out-expo)]', wide ? 'top-1/2 right-0 w-[46%] -translate-y-1/2' : 'inset-x-0', phase === 'open' ? 'delay-200' : 'pointer-events-none opacity-0 blur-[10px]', phase !== 'open' && (wide ? 'translate-x-8' : 'translate-y-6'))}
            style={wide ? undefined : { top: layout.cardHeight + 28 }}
          >
            <section ref={panel} aria-labelledby="wallet-title" inert={phase !== 'open'} className="rounded-card border border-line bg-g2 p-4">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 id="wallet-title" ref={title} tabIndex={-1} className="m-0 truncate text-[17px] font-medium outline-none">{card.nickname}</h3>
                  <p className="mt-0.5 text-xs text-fg-3">{card.brand && BRAND_LABEL[card.brand]} ending in {card.last4} · expires {card.expiry}</p>
                </div>
                <Button size="sm" variant="ghost" icon={<ArrowLeft className="size-4" />} onClick={close}>Back</Button>
              </div>
              {renderDetails?.(card)}
              <Button className="mt-4" variant={card.id === selectedId ? 'secondary' : 'primary'} block aria-pressed={card.id === selectedId} icon={card.id === selectedId ? <Check className="size-4 animate-pop-in" /> : undefined} onClick={() => { if (card.id !== selectedId) { setPickedNow(true); onSelectedChange(card.id) } }}>
                {card.id === selectedId ? 'Card in use' : 'Use this card'}
              </Button>
            </section>
          </div>
        </>
      )}
    </div>
  )
}
