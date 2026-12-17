import { useState, type ReactNode } from 'react'
import { Badge, CardCarousel, GlassCard, Progress, SegmentedControl, WarpCarousel, toast, type WarpEffect } from '@/ui'
import { money } from '../mocks/data'
import { METRIC_ITEMS, WALLET, type WalletInfo } from './mocks'

const EFFECTS: { value: WarpEffect; label: string }[] = [{ value: 'dust', label: 'Dust' }, { value: 'fold', label: 'Fold' }]

/** WebGL carousel with two effects, and the card wallet built on top of it. */
export default function CarouselPage() {
  const [effect, setEffect] = useState<WarpEffect>('dust')
  const [walletEffect, setWalletEffect] = useState<WarpEffect>('fold')
  const [selected, setSelected] = useState('corp')
  const inUse = WALLET.find((c) => c.id === selected)

  return (
    <>
      <header>
        <p className="text-[12.5px] text-fg-3">Glass design system</p>
        <h1 className="my-1 text-2xl font-medium tracking-tight sm:text-[32px]">Carousel</h1>
        <p className="max-w-xl text-[13px] text-fg-2">Drag, use the arrow keys or click a side card.</p>
      </header>

      <Stage title="Metric cards" note="Whole in the center. On the sides, it turns to dust or folds like paper." effect={effect} onEffect={setEffect}>
        <WarpCarousel aria-label="Metric cards" items={METRIC_ITEMS} effect={effect} />
      </Stage>

      <Stage title="Wallet" note={<>Click a card to open and pick it. In use: <b className="font-medium text-fg">{inUse?.nickname} ending in {inUse?.last4}</b></>} effect={walletEffect} onEffect={setWalletEffect}>
        <CardCarousel
          cards={WALLET}
          selectedId={selected}
          effect={walletEffect}
          onSelectedChange={(id) => { setSelected(id); toast(`${WALLET.find((c) => c.id === id)?.nickname} is now the card in use`) }}
          renderDetails={(card) => <Details info={WALLET.find((c) => c.id === card.id)!} />}
        />
      </Stage>
    </>
  )
}

function Stage({ title, note, effect, onEffect, children }: { title: string; note: ReactNode; effect: WarpEffect; onEffect: (e: WarpEffect) => void; children: ReactNode }) {
  return (
    <GlassCard as="section" className="overflow-clip rounded-shell animate-rise sm:p-6">
      <div className="mb-2 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="m-0 text-lg font-medium">{title}</h2>
          <p className="mt-0.5 text-xs text-fg-3">{note}</p>
        </div>
        <SegmentedControl aria-label={`Effect: ${title}`} value={effect} onChange={onEffect} options={EFFECTS} />
      </div>
      {children}
    </GlassCard>
  )
}

function Details({ info }: { info: WalletInfo }) {
  const pct = Math.round((info.used / info.limit) * 100)
  return (
    <div className="grid gap-3 text-[12.5px]">
      <div>
        <div className="mb-1.5 flex justify-between gap-3"><span className="text-fg-2">Current bill</span><b className="text-[15px] font-medium tabular-nums">{money(info.used)}</b></div>
        <Progress value={pct} />
        <div className="mt-1.5 flex justify-between gap-3 text-[11.5px] text-fg-3"><span>{pct}% of {money(info.limit)}</span><span>Closes on {info.closes}</span></div>
      </div>
      {info.recent.length ? (
        <ul className="grid gap-2 border-t border-line pt-3">
          {info.recent.map((r) => (
            <li key={r.label} className="flex items-center justify-between gap-3"><span className="min-w-0 truncate">{r.label} <span className="text-fg-3">· {r.when}</span></span><span className="tabular-nums">{money(r.value)}</span></li>
          ))}
        </ul>
      ) : (
        <p className="border-t border-line pt-3 text-fg-3"><Badge>No purchases this month</Badge></p>
      )}
    </div>
  )
}
