import { useMemo } from 'react'
import { Download, Search, TrendingUp } from 'lucide-react'
import { Avatar, Badge, Button, GlassCard, Input, cn, useCountUp } from '@/ui'
import { MonthCapsules, type MonthBar } from './MonthCapsules'
import { ScoreTicks } from './ScoreTicks'

/**
 * Donor Intelligence (E01 / E06 / E27–E29) — Dealwren's "one giant number + hand-made charts +
 * a score on every row" reproduced natively in the BGOP shell. PULSE rating is the score instrument.
 * All donors and figures are fictional demo data; the live build reads these from the donor warehouse.
 */

const MONTHS: MonthBar[] = [
  { key: '2026-07', label: 'Jul', closed: 182000, committed: 0, bestCase: 0, history: true },
  { key: '2026-08', label: 'Aug', closed: 214000, committed: 0, bestCase: 0, history: true },
  { key: '2026-09', label: 'Sep', closed: 168000, committed: 0, bestCase: 0, history: true },
  { key: '2026-10', label: 'Oct', closed: 236000, committed: 52000, bestCase: 44000 },
  { key: '2026-11', label: 'Nov', closed: 206050, committed: 142000, bestCase: 96000 },
  { key: '2026-12', label: 'Dec', closed: 0, committed: 120000, bestCase: 184000 },
]

type Donor = { name: string; city: string; pulse: number; tier: 'A' | 'B' | 'C'; office: string; capacity: number; last: string; owner: string }
const DONORS: Donor[] = [
  { name: 'Eleanor Whitfield', city: 'Blowing Rock', pulse: 9, tier: 'A', office: 'NC-11', capacity: 320000, last: 'Nov 9', owner: 'Mara Cole' },
  { name: 'The Vance Family PAC', city: 'Hendersonville', pulse: 9, tier: 'A', office: 'Statewide', capacity: 500000, last: 'Nov 1', owner: 'Ed L.' },
  { name: 'Margaret Caldwell', city: 'Pinehurst', pulse: 9, tier: 'A', office: 'NC-11', capacity: 250000, last: 'Nov 4', owner: 'Mara Cole' },
  { name: 'Colleen Pruitt', city: 'Boone', pulse: 8, tier: 'A', office: 'NC-05', capacity: 120000, last: 'Nov 6', owner: 'Rafe B.' },
  { name: 'Harold Teague', city: 'Asheville', pulse: 8, tier: 'A', office: 'NC-11', capacity: 180000, last: 'Oct 28', owner: 'Rafe B.' },
  { name: 'Priya Raman', city: 'Charlotte', pulse: 7, tier: 'B', office: 'NC-12', capacity: 64000, last: 'Sep 19', owner: 'Mara Cole' },
  { name: 'Walter Benson', city: 'Waynesville', pulse: 6, tier: 'B', office: 'NC-11', capacity: 42000, last: 'Aug 30', owner: 'Sana V.' },
  { name: 'Frank Delgado', city: 'Gastonia', pulse: 4, tier: 'C', office: 'NC-14', capacity: 12000, last: 'Jul 22', owner: 'Sana V.' },
]

const TIER_TONE = { A: 'solid', B: 'neutral', C: 'warning' } as const
const moneyShort = (v: number) => (v >= 999500 ? `$${(v / 1e6).toFixed(2).replace(/\.?0+$/, '')}M` : v >= 1000 ? `$${Math.round(v / 1000)}k` : `$${v}`)

function Chip({ label, value, trend }: { label: string; value: string; trend?: string }) {
  return (
    <GlassCard lift padding="sm" className="min-w-0">
      <p className="text-[11.5px] text-fg-3">{label}</p>
      <div className="mt-0.5 flex items-baseline gap-1.5">
        <span className="tabular text-[20px] font-semibold tracking-tight">{value}</span>
        {trend && <span className="tabular text-[11px] font-medium text-[color:var(--ac)]">{trend}</span>}
      </div>
    </GlassCard>
  )
}

export default function DonorIntelligencePage() {
  const capacity = useCountUp(4260000, 1500)
  const rated = useCountUp(12480, 1500)

  const avgPulse = useMemo(() => (DONORS.reduce((a, d) => a + d.pulse, 0) / DONORS.length).toFixed(1), [])

  return (
    <div className="grid gap-4">
      <header className="stagger">
        <p className="text-[12.5px] text-fg-3">E01 · Donor Intelligence · PULSE</p>
        <div className="mt-1 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="tabular text-4xl font-semibold leading-none tracking-tight sm:text-[64px]">
              ${(capacity / 1e6).toFixed(2)}M
            </h1>
            <p className="mt-2 text-[13.5px] text-fg-2">
              identified capacity across {Math.round(rated).toLocaleString('en-US')} PULSE-rated donors · NC-11 book
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" icon={<Download className="size-4" />}>Export</Button>
          </div>
        </div>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Chip label="A-tier donors" value="1,284" trend="+37 wk" />
        <Chip label="Avg PULSE" value={`${avgPulse}/10`} />
        <Chip label="Lapsed, at risk" value="862" trend="−4%" />
        <Chip label="Newly rated this week" value="214" trend="+12%" />
      </div>

      <GlassCard>
        <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="m-0 flex items-center gap-2 text-[14.5px] font-medium">
              <TrendingUp className="size-4 text-[color:var(--ac)]" /> Raised by month
            </h3>
            <p className="mt-0.5 text-xs text-fg-3">Raised (solid) · pledged (hatched) · forecast (outline) · hover a month</p>
          </div>
          <div className="flex items-center gap-3 text-[11.5px] text-fg-2">
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full bg-[color:var(--ac)]" /> Raised</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: '#E6A62E' }} /> Pledged</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full border border-dashed" style={{ borderColor: '#E6A62E' }} /> Forecast</span>
          </div>
        </div>
        <div className="h-[280px] w-full">
          <MonthCapsules months={MONTHS} current="2026-11" />
        </div>
      </GlassCard>

      <GlassCard padding="none">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 pt-4 sm:px-[18px]">
          <h3 className="m-0 text-[14.5px] font-medium">Top-rated donors</h3>
          <div className="w-full max-w-[240px]">
            <Input placeholder="Search donors…" aria-label="Search donors" icon={<Search className="size-4" />} />
          </div>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-y border-line text-[11.5px] uppercase tracking-wide text-fg-3">
                <th className="py-2.5 pl-4 font-medium sm:pl-[18px]">Donor</th>
                <th className="px-3 py-2.5 font-medium">PULSE</th>
                <th className="px-3 py-2.5 font-medium">Tier</th>
                <th className="px-3 py-2.5 font-medium">Office</th>
                <th className="px-3 py-2.5 text-right font-medium">Capacity</th>
                <th className="px-3 py-2.5 font-medium">Last gift</th>
                <th className="px-3 py-2.5 pr-4 font-medium sm:pr-[18px]">Steward</th>
              </tr>
            </thead>
            <tbody>
              {DONORS.map((d, i) => (
                <tr key={d.name} className={cn('text-[13px] transition-colors hover:bg-g2', i < DONORS.length - 1 && 'border-b border-line')}>
                  <td className="py-3 pl-4 sm:pl-[18px]">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={d.name} size="sm" />
                      <div className="min-w-0">
                        <p className="truncate font-medium">{d.name}</p>
                        <p className="text-[11.5px] text-fg-3">{d.city}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-3"><ScoreTicks score={d.pulse} /></td>
                  <td className="px-3 py-3"><Badge tone={TIER_TONE[d.tier]}>{d.tier}</Badge></td>
                  <td className="px-3 py-3 text-fg-2">{d.office}</td>
                  <td className="tabular px-3 py-3 text-right font-medium">{moneyShort(d.capacity)}</td>
                  <td className="px-3 py-3 text-fg-2">{d.last}</td>
                  <td className="py-3 pr-4 sm:pr-[18px]">
                    <div className="flex items-center gap-2">
                      <Avatar name={d.owner} size="xs" />
                      <span className="text-[12.5px] text-fg-2">{d.owner}</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  )
}
