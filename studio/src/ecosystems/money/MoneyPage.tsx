import { useMemo, useState } from 'react'
import { Download } from 'lucide-react'
import { Button, GlassCard, SegmentedControl, useCountUp } from '@/ui'
import { Plate, type PlateBand } from './Plate'
import { CHANNELS, CHANNEL_IDS } from './data'

/**
 * Money chain (E11 Budget · E60 Campaign Profit · E28 · E70) — Beamline's optics-bench plate, lifted.
 * The 30-day budget beam refracts through the prism into channel bands: band height = spend (or revenue)
 * share, saturation = ROAS. Fictional figures; the live build reads these from the money chain.
 */

type Row = { id: (typeof CHANNEL_IDS)[number]; spend: number; roas: number }
const ROWS: Row[] = [
  { id: 'digital', spend: 164000, roas: 4.3 },
  { id: 'mail', spend: 118000, roas: 2.1 },
  { id: 'phone', spend: 84000, roas: 3.0 },
  { id: 'email', spend: 56000, roas: 6.8 },
]
const SPEND = ROWS.reduce((a, r) => a + r.spend, 0)
const REVENUE = ROWS.reduce((a, r) => a + r.spend * r.roas, 0)
const CONV = 14820

const moneyShort = (v: number) => (v >= 999500 ? `$${(v / 1e6).toFixed(2)}M` : v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${Math.round(v)}`)
const money1 = (v: number) => `$${(v / 1000).toFixed(1)}k`

function Figure({ label, value, big, accent }: { label: string; value: string; big?: boolean; accent?: boolean }) {
  return (
    <div className="min-w-0 border-t border-line pt-2.5">
      <p className="text-[11.5px] uppercase tracking-wide text-fg-3">{label}</p>
      <p className={`tabular font-semibold tracking-tight ${big ? 'text-[34px] sm:text-[42px]' : 'text-[22px]'} ${accent ? 'text-[color:var(--ac)]' : ''} leading-none mt-1`}>{value}</p>
    </div>
  )
}

export default function MoneyPage() {
  const [mode, setMode] = useState<'Spend' | 'Revenue'>('Spend')
  const blended = useCountUp(Math.round((REVENUE / SPEND) * 100), 1400)

  const { bands, total } = useMemo(() => {
    const vals = ROWS.map((r) => ({ id: r.id, roas: r.roas, value: mode === 'Spend' ? r.spend : r.spend * r.roas }))
    const total = vals.reduce((a, v) => a + v.value, 0)
    const bands: PlateBand[] = vals.map((v) => ({ id: v.id, share: v.value / total, on: true, roas: v.roas, value: v.value }))
    return { bands, total }
  }, [mode])

  return (
    <div className="grid gap-4">
      <header className="stagger flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] text-fg-3">E11 · E60 · Money chain · optics bench</p>
          <h1 className="my-1 text-2xl font-medium tracking-tight sm:text-[32px]">Money</h1>
          <p className="text-[13.5px] text-fg-2">30-day budget {moneyShort(SPEND)} → {moneyShort(REVENUE)} raised · blended ROAS {(REVENUE / SPEND).toFixed(2)}×</p>
        </div>
        <div className="flex items-center gap-2">
          <SegmentedControl aria-label="Scale the bench by spend or revenue" options={[{ value: 'Spend', label: 'Spend' }, { value: 'Revenue', label: 'Revenue' }]} value={mode} onChange={setMode} />
          <Button variant="ghost" icon={<Download className="size-4" />}>Export</Button>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
        <Figure label="Spend" value={moneyShort(SPEND)} big />
        <Figure label="Raised" value={moneyShort(REVENUE)} big />
        <Figure label="Blended ROAS" value={`${(blended / 100).toFixed(2)}×`} big accent />
        <Figure label="Cost per donor" value={`$${(SPEND / CONV).toFixed(2)}`} />
        <Figure label="Gifts" value={CONV.toLocaleString('en-US')} />
      </div>

      {/* The optics bench — a light physics-paper plate inset into the console. */}
      <GlassCard padding="none" className="overflow-hidden" style={{ background: '#FBFAF6', border: '1px solid rgba(0,0,0,0.06)' }}>
        <div className="lab-plate relative h-[460px] w-full sm:h-[440px]">
          <Plate
            bands={bands}
            total={total}
            mode={mode}
            beamText={`Budget · 30 days · ${money1(SPEND)}`}
            label="30-day budget refracted into channels by share; saturation is ROAS"
            delay={0.1}
          />
        </div>
      </GlassCard>

      <GlassCard>
        <h3 className="m-0 mb-3 text-[14.5px] font-medium">Channel mix</h3>
        <div className="grid gap-2">
          {ROWS.map((r) => {
            const ch = CHANNELS.find((c) => c.id === r.id)!
            const share = (mode === 'Spend' ? r.spend : r.spend * r.roas) / total
            return (
              <div key={r.id} className="flex items-center gap-3">
                <span className="size-3 shrink-0 rounded-[3px]" style={{ background: ch.color }} />
                <span className="w-24 shrink-0 text-[13px] font-medium">{ch.name}</span>
                <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-g2">
                  <div className="h-full rounded-full" style={{ width: `${share * 100}%`, background: ch.color }} />
                </div>
                <span className="tabular w-14 shrink-0 text-right text-[12.5px] text-fg-2">{(share * 100).toFixed(0)}%</span>
                <span className="tabular w-16 shrink-0 text-right text-[12.5px] font-medium">{r.roas.toFixed(1)}×</span>
                <span className="tabular hidden w-16 shrink-0 text-right text-[12.5px] text-fg-3 sm:block">{money1(r.spend)}</span>
              </div>
            )
          })}
        </div>
      </GlassCard>
    </div>
  )
}
