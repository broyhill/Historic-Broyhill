import { useState } from 'react'
import { Download, EllipsisVertical, FileText, Info, Plus } from 'lucide-react'
import {
  Avatar, Badge, Button, CardHeader, DivergingBars, Donut, GlassCard, HBars, IconButton, LineChart, Menu, Progress, SegmentedControl, Waterfall, cn, toast, useCountUp, type BadgeTone,
} from '@/ui'
import { OWNERS, money } from '../mocks/data'

type Tab = 'overview' | 'sales' | 'customers'
const MONTHS = ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']
// MRR by month, in thousands: what came in (new customers and expansion) and what went out (churn).
const NEW = [6.1, 7.4, 6.8, 5.9, 7.7, 8.3, 6.6, 7.2, 8.8, 7.5, 8.1, 8.4]
const EXPANSION = [1.8, 2.3, 1.6, 2.9, 2.1, 2.6, 3.1, 2.2, 2.7, 3.3, 2.4, 2.9]
const LOST = [3.2, 2.6, 4.1, 3.7, 2.4, 3.0, 3.9, 2.8, 2.5, 3.6, 3.1, 3.5]
const MRR = 186400
const ACCOUNTS = 133
const PER_ACCOUNT = MRR / ACCOUNTS
const sum = (v: number[]) => v.reduce((a, b) => a + b, 0)
/** MRR at the end of each month, working backwards from today's value. */
const TREND = MONTHS.map((_, i) => MRR - 1000 * (sum(NEW.slice(i + 1)) + sum(EXPANSION.slice(i + 1)) - sum(LOST.slice(i + 1))))
const GROWTH = (MRR / TREND[10] - 1) * 100
const pct = (n: number) => n.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const rnd = (i: number, s: number) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x) }
const short = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toLocaleString('en-US', { maximumFractionDigits: 2 })}M` : n >= 1e3 ? `$${(n / 1e3).toLocaleString('en-US', { maximumFractionDigits: 1 })}k` : `$${Math.round(n)}`)

const ROWS = ['High', 'Medium', 'Low', 'Critical']
const COLS = ['< 20%', '20–40%', '40–60%', '60–80%', '> 80%']
const CNT = [[2, 5, 9, 14, 18], [3, 7, 11, 12, 8], [6, 8, 6, 4, 2], [9, 5, 3, 1, 0]]
const POOL = ['Palmera Group', 'Stonebrook Ltd.', 'Mesa Verde', 'Juniper & Co.', 'Harbor Loft', 'Cedar Ridge', 'Alder & Co.', 'Linden Labs', 'Olivar Farms', 'Glass Pavilion', 'Duna Home', 'Northway Freight', 'Atlas Health', 'Pinecrest Tech', 'Ventura Foods', 'Marea Insurance', 'Boreal Edu', 'Quartz Finance']
const isRisk = (r: number, c: number) => r === 3 || (r === 2 && c < 3) || (c === 0 && r >= 1)

export default function DashboardPage() {
  const [tab, setTab] = useState<Tab>('overview')
  const k = useCountUp(1, 1300)

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-medium tracking-tight sm:text-[26px]">Performance</h1>
        <div className="flex items-center gap-2">
          <SegmentedControl variant="tabs" aria-label="Dashboard sections" value={tab} onChange={setTab} options={[{ value: 'overview', label: 'Overview' }, { value: 'sales', label: 'Sales' }, { value: 'customers', label: 'Customers' }]} />
          <IconButton label="Export CSV" icon={<Download className="size-4" />} onClick={() => toast('CSV export started')} />
        </div>
      </header>

      <GlassCard padding="none" className="grid overflow-hidden lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="p-4 sm:p-5">
          <p className="text-[13px] text-fg-2">Monthly recurring revenue</p>
          <div className="mt-1 mb-3 flex flex-wrap items-center gap-3"><b className="text-[30px] leading-none font-medium tracking-tight tabular-nums sm:text-[40px]">{money(Math.round(MRR * k))}</b><Badge tone="success">+{pct(GROWTH)}% this month</Badge></div>
          <LineChart values={TREND} height={110} label="Recurring revenue over the last 12 months" />
          <p className="mt-1.5 flex justify-between text-xs text-fg-3"><span>December · {short(TREND[0])}</span><span>November</span></p>
        </div>
        <dl className="grid grid-cols-1 divide-y divide-line border-line max-lg:border-t sm:max-lg:grid-cols-3 sm:max-lg:divide-x sm:max-lg:divide-y-0 lg:border-l">
          {[
            ['Active customers', String(Math.round(ACCOUNTS * k)), '6 new in November'],
            ['Revenue per customer', money(Math.round(PER_ACCOUNT * k)), 'monthly average'],
            ['Churn', `${pct((LOST[11] * 1000 * k * 100) / TREND[10])}%`, 'within the 2.5% limit'],
          ].map(([l, v, note]) => (
            <div key={l} className="flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:max-lg:flex-col sm:max-lg:items-start">
              <dt className="text-[13px] text-fg-2">{l}<span className="block text-xs text-fg-3">{note}</span></dt>
              <dd className="text-[22px] font-medium tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      </GlassCard>

      {tab === 'overview' && <Overview />}
      {tab === 'sales' && <Sales />}
      {tab === 'customers' && <Clients />}
    </>
  )
}

function Overview() {
  const [range, setRange] = useState<'3' | '6' | '12'>('6')
  const [goals, setGoals] = useState([72, 75, 68, 88])
  const from = 12 - Number(range)
  const added = NEW.map((v, i) => v + EXPANSION[i])
  const gained = sum(NEW.slice(from)) * 1000, grown = sum(EXPANSION.slice(from)) * 1000, gone = sum(LOST.slice(from)) * 1000

  return (
    <div className="stagger grid grid-cols-1 gap-3.5 lg:grid-cols-[320px_minmax(0,1fr)]">
      <GlassCard className="flex flex-col lg:row-span-2">
        <CardHeader title="Team goals" description="Tap + to log progress" />
        <ul className="flex flex-1 flex-col justify-between gap-1">
          {[['Q4 revenue', '$1.09M of $1.52M'], ['New customers', '6 of 8 in November'], ['NPS', '68 of 100 points'], ['12-month retention', '88% of contracts']].map(([name, meta], i) => (
            <li key={name} className="border-b border-line py-3 last:border-0">
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <span className="min-w-0"><b className="block truncate text-[13.5px] font-medium">{name}</b><span className="text-xs text-fg-3">{meta}</span></span>
                <span className="flex items-center gap-2"><b className="font-medium tabular-nums">{goals[i]}%</b><IconButton size="sm" label={`Advance ${name}`} icon={<Plus className="size-4" />} onClick={() => setGoals((g) => g.map((x, j) => (j === i ? Math.min(100, x + 5) : x)))} /></span>
              </div>
              <Progress value={goals[i]} />
            </li>
          ))}
        </ul>
        <Button block className="mt-3" onClick={() => toast('Goal creation comes in the next phase')}>New goal</Button>
      </GlassCard>
      <GlassCard>
        <CardHeader title="How MRR grew" description={`From start to end of the last ${range} months`} action={<SegmentedControl aria-label="Period" value={range} onChange={setRange} options={[{ value: '3', label: '3 m' }, { value: '6', label: '6 m' }, { value: '12', label: '12 m' }]} />} />
        <Waterfall
          format={short}
          steps={[
            { label: 'Start', value: MRR - gained - grown + gone, total: true },
            { label: 'New customers', value: gained },
            { label: 'Expansion', value: grown },
            { label: 'Churned', value: -gone },
            { label: 'Today', value: MRR, total: true },
          ]}
        />
      </GlassCard>
      <GlassCard>
        <CardHeader title="In and out" description="MRR won and churned, month by month" />
        <DivergingBars labels={MONTHS.slice(from)} up={added.slice(from)} down={LOST.slice(from)} upLabel="In" downLabel="Out" format={(v) => short(v * 1000)} />
      </GlassCard>
    </div>
  )
}

function Sales() {
  const [per, setPer] = useState<'m' | 'p' | 'q'>('m')
  const f = per === 'm' ? 1 : per === 'p' ? 0.9 : 2.85
  const origins: [string, number, string][] = [['Referral', 86200, '#4CC38A'], ['Inbound', 71400, '#8FB8F0'], ['Outbound', 58300, '#E9E2C8'], ['Partners', 41900, '#F2C65A'], ['Events', 27600, '#F0A05A'], ['Marketplace', 19080, '#B6A4F0'], ['Upsell', 13000, '#E89AB8']]
  const sellers = [['Helena Duarte', 121400], ['Caio Menezes', 88700], ['Ada Fisher', 64900], ['Rafael Moore', 42480]] as const
  return (
    <div className="stagger grid grid-cols-1 gap-3.5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
      <GlassCard className="flex flex-col lg:order-last">
        <CardHeader title="Revenue by source" description="Where won deals came from" action={<SegmentedControl aria-label="Period" value={per} onChange={setPer} options={[{ value: 'm', label: 'This month' }, { value: 'p', label: 'Last month' }, { value: 'q', label: '3 months' }]} />} />
        <HBars className="flex-1 justify-between" items={origins.map(([label, v, color], i) => { const val = per === 'm' ? v : v * f * (0.92 + rnd(i, per.charCodeAt(0)) * 0.16); return { label, value: val, display: short(val), color } })} />
      </GlassCard>
      <div className="flex flex-col gap-3.5">
        <GlassCard>
          <CardHeader title="Won vs. lost" description="Deals closed this month" />
          <div className="flex flex-wrap items-center gap-4">
            <Donut value={65} label="won" />
            <div className="min-w-[150px] flex-1 text-[13px]">
              <div className="flex justify-between py-1.5"><span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-accent" />Won</span><b className="font-medium">11 · $317.5k</b></div>
              <div className="flex justify-between py-1.5"><span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-g3" />Lost</span><b className="font-medium">6 · $142k</b></div>
              <p className="text-xs text-fg-3">Top reason for loss: price</p>
            </div>
          </div>
        </GlassCard>
        <GlassCard>
          <CardHeader title="By rep" description="Revenue closed in November" />
          {sellers.map(([name, v], i) => (
            <div key={name} className="grid grid-cols-[110px_minmax(0,1fr)_76px] items-center gap-3 py-1.5 text-[12.5px]">
              <span className="flex items-center gap-2"><Avatar name={name} size="xs" tone={OWNERS[i].avatar} />{name.split(' ')[0]}</span>
              <div className="h-2 overflow-hidden rounded bg-g3"><div className="h-full origin-left rounded bg-accent [animation:grow-x_1s_var(--ease-out-expo)_both]" style={{ width: `${(v / 121400) * 100}%`, animationDelay: `${i * 80}ms` }} /></div>
              <b className="text-right font-medium">{short(v)}</b>
            </div>
          ))}
        </GlassCard>
      </div>
    </div>
  )
}

function Clients() {
  const [sel, setSel] = useState<[number, number]>([3, 0])
  const [r, c] = sel
  const n = CNT[r][c]
  const list = Array.from({ length: Math.min(n, 5) }, (_, i) => POOL[(r * 5 + c * 3 + i * 7) % POOL.length])
  const weeks = ['Aug 24', 'Aug 31', 'Sep 7', 'Sep 14', 'Sep 21', 'Sep 28', 'Oct 5', 'Oct 12', 'Oct 19', 'Oct 26', 'Nov 2', 'Nov 9']
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
  return (
    <>
      <div className="stagger grid grid-cols-1 gap-3.5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <GlassCard>
          <CardHeader title="Portfolio health" description="Accounts by engagement (rows) and product usage (columns) · tap a cell" />
          <div className="overflow-x-auto">
            <div className="grid min-w-[460px] grid-cols-[76px_repeat(5,minmax(0,1fr))] items-center gap-1.5">
              <span />
              {COLS.map((x) => <span key={x} className="text-center text-[11px] text-fg-3">{x}</span>)}
              {ROWS.map((label, ri) => (
                <div key={label} className="contents">
                  <span className="text-[11.5px] text-fg-2">{label}</span>
                  {COLS.map((cl, ci) => {
                    const cnt = CNT[ri][ci], risk = isRisk(ri, ci), a = 0.16 + (cnt / 18) * 0.74, on = r === ri && c === ci
                    return (
                      <button
                        key={cl}
                        type="button"
                        aria-label={`${label} engagement, usage ${cl}: ${cnt} accounts`}
                        aria-pressed={on}
                        onClick={() => setSel([ri, ci])}
                        className={cn('flex h-14 flex-col items-center justify-center rounded-[11px] border border-line transition-[transform,box-shadow] duration-200 hover:scale-105 [animation:ring-in_.5s_var(--ease-out-expo)_both]', on && 'shadow-[0_0_0_2px_var(--ac),0_10px_24px_-10px_rgb(0_0_0/.6)]', a > 0.5 && !risk ? 'text-accent-fg' : 'text-fg')}
                        style={{ background: cnt === 0 ? 'var(--g2)' : risk ? `rgba(var(--terra), ${a.toFixed(2)})` : `color-mix(in srgb, var(--ac) ${Math.round(a * 100)}%, transparent)`, animationDelay: `${(ri * 5 + ci) * 25}ms` }}
                      >
                        <b className="text-[17px] leading-none font-semibold">{cnt}</b>
                        <span className="text-[10.5px] opacity-85">{short(cnt * PER_ACCOUNT)}</span>
                      </button>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
          <div className="mt-3 flex gap-3.5 text-[11.5px] text-fg-3"><span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-[rgba(var(--terra),.8)]" />At risk</span><span className="flex items-center gap-1.5"><i className="size-2 rounded-full bg-accent" />Healthy</span></div>
        </GlassCard>
        <GlassCard key={`${r}-${c}`} className="animate-rise">
          <p className="text-xs text-fg-3">Engagement {ROWS[r].toLowerCase()} · usage {COLS[c]}</p>
          <div className="my-1.5 flex items-baseline gap-2"><span className="text-[32px] leading-none font-medium">{n}</span><span className="text-fg-2">accounts</span></div>
          <p className="mb-2.5 text-xs text-fg-3">{short(n * PER_ACCOUNT)} of MRR in this range</p>
          {list.map((name, i) => (
            <div key={name} className="flex items-center gap-2.5 border-b border-line py-2 text-[12.5px] last:border-0">
              <span className="grid size-8 shrink-0 place-items-center rounded-[9px] bg-g3 text-[11px] font-semibold">{name.slice(0, 2).toUpperCase()}</span>
              <span className="min-w-0 flex-1"><b className="block truncate font-medium">{name}</b><span className="text-xs text-fg-3">{OWNERS[(i + r) % 4].label}</span></span>
              <Badge tone={isRisk(r, c) ? 'danger' : 'success'}>{isRisk(r, c) ? 'At risk' : 'Healthy'}</Badge>
            </div>
          ))}
          {n > 5 && <p className="pt-2 text-xs text-ink">+ {n - 5} accounts</p>}
          {n === 0 && <p className="text-xs text-fg-3">No accounts in this range.</p>}
        </GlassCard>
      </div>
      <ExpiringSoon />
      <GlassCard>
        <CardHeader title="Activity by day" description="Calls, meetings and emails over the last 12 weeks" />
        <div className="overflow-x-auto">
          <div className="grid min-w-[560px] grid-cols-[34px_repeat(12,minmax(0,1fr))] items-center gap-1 text-[10.5px] text-fg-3">
            <span />
            {weeks.map((w) => <span key={w} className="text-center">{w}</span>)}
            {days.map((d, ri) => (
              <div key={d} className="contents">
                <span>{d}</span>
                {weeks.map((w, ci) => { const o = Math.min(1, (ri >= 5 ? 0.1 : 0.35) + rnd(ri * 12 + ci, 11) * (ri >= 5 ? 0.3 : 0.65)); return <span key={w} title={`${d} ${w}: ${Math.round(o * 42)} activities`} className="h-[18px] rounded bg-accent [animation:scale-in_.5s_var(--ease-out-expo)_both]" style={{ opacity: o, animationDelay: `${(ci * 7 + ri) * 12}ms` }} /> })}
              </div>
            ))}
          </div>
        </div>
      </GlassCard>
    </>
  )
}

/** Contracts and documents due soon; the renewal agent handles most of them on its own. */
const EXPIRING: { doc: string; who: string; when: string; tone: BadgeTone; done?: boolean }[] = [
  { doc: 'Annual contract', who: 'Marea Insurance · renews Nov 28', when: 'In 10 days', tone: 'warning' },
  { doc: 'Expansion proposal', who: 'Ventura Foods · valid until today', when: 'Today', tone: 'danger' },
  { doc: 'Price amendment', who: 'Atlas Health · signature pending', when: 'In 21 days', tone: 'neutral' },
  { doc: 'Data privacy terms', who: 'Pinecrest Tech · signed Nov 3', when: 'Done', tone: 'neutral', done: true },
]

function ExpiringSoon() {
  const [done, setDone] = useState<string[]>([])
  return (
    <GlassCard>
      <CardHeader title="Due soon" description="Contracts, proposals and terms for the next 30 days" />
      <ul className="grid grid-cols-1 gap-2">
        {EXPIRING.map((e) => {
          const ok = e.done || done.includes(e.doc)
          return (
            <li key={e.doc} className="flex items-center gap-3 rounded-xl border border-line bg-g2 p-2.5">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-g3 text-fg-2" aria-hidden><FileText className="size-4" /></span>
              <span className="min-w-0 flex-1"><b className="block truncate text-[13px] font-medium">{e.doc}</b><span className="block truncate text-xs text-fg-3">{e.who}</span></span>
              <Badge tone={ok ? 'neutral' : e.tone}>{ok ? 'Done' : e.when}</Badge>
              <Menu
                label={`Actions for ${e.doc}`}
                trigger={<IconButton size="sm" variant="ghost" label={`Actions for ${e.doc}`} icon={<EllipsisVertical className="size-4" />} />}
                items={[
                  { label: 'Open document', onSelect: () => toast(`Opening ${e.doc}`) },
                  { label: 'Mark as done', onSelect: () => { setDone((d) => [...d, e.doc]); toast(`${e.doc} marked as done`) } },
                  { label: 'Ask the agent to renew', onSelect: () => toast('The renewal agent will prepare the proposal') },
                ]}
              />
            </li>
          )
        })}
      </ul>
      <p className="mt-3 flex gap-2 rounded-xl bg-g2 p-3 text-xs text-fg-2"><Info className="mt-px size-3.5 shrink-0" aria-hidden />The renewal agent reviews contracts every morning and prepares the proposals. Only Ventura Foods needs you today.</p>
    </GlassCard>
  )
}
