import { useMemo, useState, type ReactNode } from 'react'
import { Download, Plus } from 'lucide-react'
import {
  BarChart, Button, CardHeader, GlassCard, HBars, SegmentedControl, Select, Switch, toast,
} from '@/ui'
import { OWNERS } from '../mocks/data'
import {
  APPT_STATUS, APPT_TYPES, CHANNELS, PERIODS, SAVED_INITIAL, TABS,
  baseWonRevenue, bucketLabels, ownerFactor, pipelinePerOwner, series, stageCounts,
  type PerId, type SavedReport, type TabId,
} from './mocks'

const short = (n: number) => `$${(n / 1e3).toLocaleString('en-US', { maximumFractionDigits: 1 })}k`
const pct = (n: number) => `${Math.round(n)}%`

type Kpi = { label: string; value: ReactNode; sub: string; tone?: 'success' | 'warning' | 'danger' }

type Report = {
  kpis: Kpi[]
  chart: { title: string; sub: string; total: string; values: number[]; labels: string[]; format: (v: number) => string }
  rows1: { title: string; sub: string; items: { label: string; value: number; display: ReactNode; color?: string }[] }
  rows2: { title: string; sub: string; items: { label: string; value: number; display: ReactNode; color?: string }[] }
  table: { title: string; sub: string; head: { label: string; num?: boolean }[]; rows: ReactNode[][] }
}

/** Reports: Sales, Support and Calendar in three tabs, with period and owner filters. */
export default function ReportsPage() {
  const [tab, setTab] = useState<TabId>('sales')
  const [per, setPer] = useState<PerId>('30d')
  const [owner, setOwner] = useState('')
  const [saved, setSaved] = useState<SavedReport[]>(SAVED_INITIAL)

  const perIdx = PERIODS.findIndex((p) => p.value === per)
  const period = PERIODS[perIdx]
  const ownF = ownerFactor(owner)
  const labels = useMemo(() => bucketLabels(per), [per])

  const report = useMemo<Report>(() => buildReport(tab, per, owner, ownF, labels, period.factor, period.nBuckets, period.longLabel), [tab, per, owner, ownF, labels, period.factor, period.nBuckets, period.longLabel])

  const addSaved = () => {
    const name = `${TABS.find((t) => t.value === tab)!.label} · ${period.longLabel}`
    setSaved((s) => [...s, { name, freq: 'Every Monday, 08:00', to: owner || 'Leadership', on: true, tab }])
    toast('Report saved and scheduled')
  }

  return (
    <>
      <header className="stagger flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] text-fg-3">Reports · {period.longLabel}</p>
          <h1 className="my-1 text-2xl font-medium tracking-tight sm:text-[32px]">Reports</h1>
          <p className="max-w-xl text-[13.5px] text-fg-2">Sales, support and calendar in one place. The numbers come from the pipeline, conversations and calendar in this template.</p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <Button className="flex-1 sm:flex-none" icon={<Download className="size-4" />} onClick={() => toast(`Creating PDF: ${TABS.find((t) => t.value === tab)!.label} · ${period.longLabel}`)}>Export PDF</Button>
          <Button className="flex-1 sm:flex-none" variant="primary" icon={<Plus className="size-4" />} onClick={addSaved}>Save report</Button>
        </div>
      </header>

      <GlassCard className="z-[4]" padding="sm">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <SegmentedControl<TabId>
            aria-label="Report area"
            variant="tabs"
            value={tab}
            onChange={setTab}
            options={TABS}
          />
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <SegmentedControl<PerId>
              aria-label="Period"
              value={per}
              onChange={setPer}
              options={PERIODS.map(({ value, label }) => ({ value, label }))}
            />
            <div className="min-w-[160px] flex-1 sm:w-52 sm:flex-none">
              <Select
                size="sm"
                searchable
                searchPlaceholder="Search person…"
                aria-label="Filter by owner"
                value={owner}
                onChange={setOwner}
                placeholder="Owner"
                options={[{ value: '', label: 'Whole team', description: `${OWNERS.length} people` }, ...OWNERS]}
                renderValue={(s) => (s[0]?.value ? s[0].label.split(' ')[0] : 'Whole team')}
              />
            </div>
          </div>
        </div>
      </GlassCard>

      <div className="stagger grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {report.kpis.map((k) => (
          <GlassCard key={k.label} lift>
            <span className="text-xs text-fg-2">{k.label}</span>
            <div className="my-2 text-[26px] font-medium tabular-nums">{k.value}</div>
            <span className={cls('inline-flex h-6 items-center rounded-full px-2.5 text-[11.5px] font-medium', toneClass(k.tone))}>{k.sub}</span>
          </GlassCard>
        ))}
      </div>

      <div className="stagger grid grid-cols-1 gap-3.5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <GlassCard>
          <CardHeader title={report.chart.title} description={report.chart.sub} action={<b className="text-[13px] font-medium tabular-nums">{report.chart.total}</b>} />
          <BarChart
            series={[{ values: report.chart.values, tone: 'accent' }]}
            labels={report.chart.labels}
            height={196}
            format={report.chart.format}
          />
        </GlassCard>
        <GlassCard>
          <CardHeader title={report.rows1.title} description={report.rows1.sub} />
          <HBars items={report.rows1.items} />
        </GlassCard>
      </div>

      <div className="stagger grid grid-cols-1 gap-3.5 lg:grid-cols-2">
        <GlassCard>
          <CardHeader title={report.rows2.title} description={report.rows2.sub} />
          <HBars items={report.rows2.items} />
        </GlassCard>
        <GlassCard>
          <CardHeader title={report.table.title} description={report.table.sub} />
          <div className="overflow-x-auto rounded-[14px] border border-line">
            <table className="w-full border-collapse text-[13px]">
              <caption className="sr-only">{report.table.title}</caption>
              <thead>
                <tr>
                  {report.table.head.map((h) => (
                    <th key={h.label} scope="col" className={cls('border-b border-line bg-g2 px-3 py-2.5 text-xs font-medium whitespace-nowrap text-fg-3', h.num ? 'text-right' : 'text-left')}>{h.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {report.table.rows.map((r, i) => (
                  <tr key={i} className="animate-fade-in">
                    {r.map((cell, j) => (
                      <td key={j} className={cls('border-b border-line px-3 py-2 whitespace-nowrap', report.table.head[j]?.num && 'text-right tabular-nums')}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </div>

      <GlassCard>
        <CardHeader title="Saved reports" description="Emailed automatically to whoever you choose" />
        <ul className="flex flex-col">
          {saved.map((x, i) => (
            <li key={`${x.name}-${i}`} className="flex flex-wrap items-center gap-2.5 border-b border-line py-2.5 last:border-0">
              <span className="min-w-0 flex-1">
                <b className="block truncate text-[13px] font-medium">{x.name}</b>
                <span className="block truncate text-xs text-fg-3">{x.freq} · {x.to}</span>
              </span>
              <Button size="sm" onClick={() => { setTab(x.tab); toast(`Opening: ${x.name}`) }}>Open</Button>
              <span className="flex items-center gap-2 text-xs text-fg-2">
                <span>Auto-send</span>
                <Switch
                  checked={x.on}
                  onCheckedChange={(v) => {
                    setSaved((all) => all.map((y, j) => (j === i ? { ...y, on: v } : y)))
                    toast(v ? 'Auto-send turned on' : 'Auto-send paused')
                  }}
                  label={`Auto-send for ${x.name}`}
                />
              </span>
            </li>
          ))}
        </ul>
      </GlassCard>
    </>
  )
}

function cls(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(' ')
}

function toneClass(tone?: Kpi['tone']) {
  if (tone === 'success') return 'bg-soft text-ink'
  if (tone === 'warning') return 'bg-warn/15 text-warn'
  if (tone === 'danger') return 'bg-bad/15 text-bad'
  return 'bg-g3 text-fg-2'
}

function buildReport(tab: TabId, per: PerId, owner: string, ownF: number, labels: string[], perF: number, nB: number, perL: string): Report {
  if (tab === 'sales') {
    const revenue = baseWonRevenue * perF * ownF
    const wonN = Math.max(1, Math.round(9 * perF * ownF))
    const values = series(revenue, PERIODS.findIndex((p) => p.value === per), 61, nB)
    const sc = stageCounts(owner)
    const byOwner = pipelinePerOwner(owner).map((x) => ({ ...x, value: x.value * perF }))
    const mxFunnel = Math.max(...sc.map((s) => s.count)) || 1
    const mxOwner = Math.max(...byOwner.map((x) => x.value)) || 1
    return {
      kpis: [
        { label: 'Closed revenue', value: short(revenue), sub: '+12.4% vs. previous', tone: 'success' },
        { label: 'Deals won', value: wonN, sub: perL.toLowerCase() },
        { label: 'Average deal', value: short(revenue / wonN), sub: '+3.1%', tone: 'success' },
        { label: 'Win rate', value: '28%', sub: '23-day average cycle' },
      ],
      chart: { title: 'Closed revenue', sub: perL, total: short(revenue), values, labels, format: (v) => short(v) },
      rows1: {
        title: 'Conversion funnel',
        sub: 'Deals by stage and conversion to the next one',
        items: sc.map((x, i) => {
          const conv = i < sc.length - 1 && x.count ? ` · ${Math.round((sc[i + 1].count / x.count) * 100)}%` : ''
          return { label: x.stage.title, value: x.count || 0.01, display: <>{x.count}{conv}</>, color: x.stage.color }
        }).map((it) => ({ ...it, value: Math.max(it.value, mxFunnel * 0.02) })),
      },
      rows2: {
        title: 'Pipeline by rep',
        sub: 'Total deal value',
        items: byOwner.map((x) => ({ label: x.owner.value.split(' ')[0], value: Math.max(x.value, mxOwner * 0.02), display: short(x.value) })),
      },
      table: {
        title: 'Team ranking',
        sub: perL,
        head: [{ label: 'Sales rep' }, { label: 'Won', num: true }, { label: 'Revenue', num: true }, { label: 'Rate', num: true }],
        rows: byOwner.slice().sort((a, b) => b.value - a.value).map((x, i) => [
          `${i + 1}. ${x.owner.value}`,
          Math.max(1, Math.round(wonN * (0.4 - i * 0.08))),
          short(x.value * 0.31),
          `${34 - i * 4}%`,
        ]),
      },
    }
  }
  if (tab === 'service') {
    const conv = Math.round(184 * perF * ownF)
    const values = series(conv, PERIODS.findIndex((p) => p.value === per), 71, nB)
    const list = owner ? OWNERS.filter((o) => o.value === owner) : OWNERS
    const dist = [0.34, 0.27, 0.23, 0.16]
    const agents = list.map((o) => {
      const idx = OWNERS.findIndex((x) => x.value === o.value)
      return { owner: o, n: Math.round(conv * dist[idx] / (owner ? dist[idx] : 1)) }
    })
    return {
      kpis: [
        { label: 'Conversations', value: conv, sub: '+9% vs. previous', tone: 'success' },
        { label: '1st reply (median)', value: '4 min', sub: '−38 s vs. previous', tone: 'success' },
        { label: 'Resolved', value: '86%', sub: 'goal 85%', tone: 'success' },
        { label: 'Satisfaction (CSAT)', value: '4.7', sub: '212 ratings' },
      ],
      chart: { title: 'Conversations received', sub: perL, total: `${conv} conversations`, values, labels, format: (v) => `${Math.round(v)} conversations` },
      rows1: {
        title: 'By channel',
        sub: 'Where conversations come from',
        items: CHANNELS.map((c) => ({
          label: c.label,
          value: c.share,
          display: `${Math.round((conv * c.share) / 100)} · ${c.share}%`,
          color: c.color,
        })),
      },
      rows2: {
        title: 'AI and team',
        sub: 'Who resolved the conversations',
        items: [
          { label: 'AI only', value: 38, display: '38%' },
          { label: 'AI → human', value: 24, display: '24%' },
          { label: 'Human only', value: 38, display: '38%' },
        ],
      },
      table: {
        title: 'Performance by agent',
        sub: perL,
        head: [{ label: 'Agent' }, { label: 'Conversations', num: true }, { label: '1st reply', num: true }, { label: 'CSAT', num: true }],
        rows: agents.map((a, i) => {
          const csat = ['4.9', '4.7', '4.6', '4.4'][OWNERS.findIndex((o) => o.value === a.owner.value)] ?? '4.5'
          return [a.owner.value, a.n, `${3 + i} min`, csat]
        }),
      },
    }
  }
  // calendar
  const total = Math.round((perF >= 3 ? 64 : 24) * ownF * perF)
  const values: number[] = []
  const nB2 = nB
  for (let i = 0; i < nB2; i++) {
    const s = Math.sin((i + PERIODS.findIndex((p) => p.value === per) * 10) * 1.3) * 0.5 + 0.6
    values.push(Math.max(1, Math.round((total / nB2) * (0.75 + s * 0.5))))
  }
  const sum = values.reduce((a, b) => a + b, 0)
  const typeCount = APPT_TYPES.map((t, i) => ({ label: t, value: Math.max(2, Math.round((sum * [0.28, 0.22, 0.2, 0.15, 0.15][i]) || 2)), display: '' }))
  typeCount.forEach((t) => { t.display = String(t.value) })
  const team = (owner ? OWNERS.filter((o) => o.value === owner) : OWNERS).map((o, i) => {
    const n = Math.max(1, Math.round((sum * [0.3, 0.28, 0.24, 0.18][i % 4]) || 1))
    return { label: o.value.split(' ')[0], value: n, display: String(n), color: ['#4CC38A', '#8FB8F0', '#F2A93B', '#B6A4F0'][i % 4] }
  })
  const done = Math.round(sum * 0.72)
  const noShow = Math.round(sum * 0.08)
  const cancelled = Math.round(sum * 0.06)
  const scheduled = sum - done - noShow - cancelled
  const counts: Record<(typeof APPT_STATUS)[number]['id'], number> = {
    SCHEDULED: scheduled,
    DONE: done,
    NO_SHOW: noShow,
    CANCELLED: cancelled,
  }
  return {
    kpis: [
      { label: 'Scheduled', value: sum, sub: perL.toLowerCase() },
      { label: 'Show-up rate', value: done + noShow ? `${Math.round((done / (done + noShow)) * 100)}%` : '—', sub: `${done} completed`, tone: 'success' },
      { label: 'No-shows', value: noShow, sub: 'automatic reminder on', tone: noShow ? 'warning' : undefined },
      { label: 'Cancellations', value: cancelled, sub: sum ? pct((cancelled / sum) * 100) + ' of total' : '—' },
    ],
    chart: { title: 'Meetings held', sub: `${perL}${perF >= 3 ? ' · estimated' : ''}`, total: `${sum} in this period`, values, labels, format: (v) => `${Math.round(v)} events` },
    rows1: { title: 'By type', sub: 'Valid meetings', items: typeCount },
    rows2: { title: 'By person', sub: 'Team load', items: team },
    table: {
      title: 'By status',
      sub: perL,
      head: [{ label: 'Status' }, { label: 'Count', num: true }, { label: '% of total', num: true }],
      rows: APPT_STATUS.map((s) => [s.label, counts[s.id], sum ? `${Math.round((counts[s.id] / sum) * 100)}%` : '—']),
    },
  }
}
