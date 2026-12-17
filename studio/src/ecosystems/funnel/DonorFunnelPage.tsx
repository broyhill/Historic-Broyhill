import { useMemo, useState } from 'react'
import { Download, Sparkles } from 'lucide-react'
import { Button, GlassCard, SegmentedControl } from '@/ui'
import { PipelineFunnel } from './PipelineFunnel'
import { STAGES, type StageId, type StageTotals } from './stages'
import { moneyShort } from './format'

/**
 * Donor Funnel — the Dealflow 3D canvas funnel ported behind the NC First shell and recolored
 * to the BGOP crimson/gold ramp. Donors pour in, drop out at each stage, and gifts shoot into
 * the cycle-goal ring. All figures below are fictional demo data (no real donors): the live
 * build reads these from E64 (Funnel/LP Gateway) and E01 (Donor Intelligence).
 */

/** Individual processed gifts this cycle — the intro burst that fills the goal ring. Fictional. */
const GIFTS = [
  6800, 6800, 5000, 5000, 5000, 3300, 3300, 3300, 3300, 2500,
  2500, 2500, 2500, 2500, 1000, 1000, 1000, 1000, 1000, 1000,
  1000, 500, 500, 500, 500, 500, 500, 500, 250, 250,
  250, 250, 250, 10000, 10000, 10000, 15000, 15000, 20000, 25000, 35000,
]
const DONATED = GIFTS.reduce((a, b) => a + b, 0)

const TOTALS: StageTotals = {
  prospect: { count: 1860, value: 0 },
  identified: { count: 640, value: 560000 },
  engaged: { count: 288, value: 412000 },
  solicited: { count: 146, value: 324000 },
  pledged: { count: 58, value: 142000 },
  donated: { count: GIFTS.length, value: DONATED },
}
const LEADS = 214 // new prospects identified this cycle
const QUOTA = 360000 // cycle fundraising goal
const COMMIT_FRAC = (TOTALS.donated.value + TOTALS.pledged.value) / QUOTA

const money = (v: number) => `$${Math.round(v).toLocaleString('en-US')}`

function Kpi({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <GlassCard lift className="min-w-0">
      <p className="text-[12px] text-fg-3">{label}</p>
      <p className="tabular mt-1 text-[26px] font-semibold tracking-tight">{value}</p>
      <p className="mt-0.5 text-[12px] text-fg-2">{sub}</p>
    </GlassCard>
  )
}

export default function DonorFunnelPage() {
  const [mode, setMode] = useState<'Count' | 'Value'>('Count')

  const stats = useMemo(() => {
    const openValue = (['identified', 'engaged', 'solicited', 'pledged'] as StageId[]).reduce((a, s) => a + TOTALS[s].value, 0)
    const inFunnel = STAGES.reduce((a, s) => a + TOTALS[s.id].count, 0)
    const att = TOTALS.donated.value / QUOTA
    const askToGift = TOTALS.donated.count / (TOTALS.solicited.count + TOTALS.pledged.count + TOTALS.donated.count)
    return { openValue, inFunnel, att, askToGift }
  }, [])

  return (
    <div className="grid gap-4">
      <header className="stagger flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] text-fg-3">E64 · Donor funnel</p>
          <h1 className="my-1 text-2xl font-medium tracking-tight sm:text-[32px]">Donor Funnel</h1>
          <p className="text-[13.5px] text-fg-2">
            {stats.inFunnel.toLocaleString('en-US')} donors in the funnel · {money(stats.openValue)} in open potential · {money(TOTALS.donated.value)} raised toward {money(QUOTA)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <SegmentedControl
            aria-label="Funnel labels show counts or dollars"
            options={[{ value: 'Count', label: 'Donors' }, { value: 'Value', label: 'Dollars' }]}
            value={mode}
            onChange={setMode}
          />
          <Button variant="ghost" icon={<Download className="size-4" />}>Export</Button>
        </div>
      </header>

      {/* Signature hero: the 3D glass funnel. Always on a deep-navy bed so the glass reads in either theme. */}
      <GlassCard
        padding="none"
        className="relative overflow-hidden border-white/10"
        style={{ background: 'radial-gradient(130% 120% at 72% 8%, #16203f 0%, #0b1226 46%, #070c1b 100%)' }}
      >
        <div className="flex flex-wrap items-start justify-between gap-2 px-5 pt-4">
          <div>
            <h3 className="m-0 flex items-center gap-2 text-[14.5px] font-medium text-white">
              <Sparkles className="size-4" style={{ color: '#F2C14E' }} /> Pipeline funnel
            </h3>
            <p className="mt-0.5 text-xs text-white/50">This cycle · donors by stage, gifts flowing into the goal ring</p>
          </div>
          <span className="tabular rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-white/70">
            {Math.round(stats.att * 100)}% to cycle goal
          </span>
        </div>
        <div className="relative h-[460px] w-full sm:h-[440px]">
          <PipelineFunnel
            totals={TOTALS}
            leads={LEADS}
            wonValues={GIFTS}
            quota={QUOTA}
            commitFrac={COMMIT_FRAC}
            signal={null}
            mode={mode}
            delay={0.1}
          />
        </div>
      </GlassCard>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Raised this cycle" value={moneyShort(TOTALS.donated.value)} sub={`${TOTALS.donated.count} gifts · ${Math.round(stats.att * 100)}% of goal`} />
        <Kpi label="Open potential" value={moneyShort(stats.openValue)} sub={`${(TOTALS.identified.count + TOTALS.engaged.count + TOTALS.solicited.count + TOTALS.pledged.count).toLocaleString('en-US')} donors in motion`} />
        <Kpi label="Pledged, not yet in" value={moneyShort(TOTALS.pledged.value)} sub={`${TOTALS.pledged.count} commitments to collect`} />
        <Kpi label="Ask → gift rate" value={`${Math.round(stats.askToGift * 100)}%`} sub="solicited donors who gave" />
      </div>
    </div>
  )
}
