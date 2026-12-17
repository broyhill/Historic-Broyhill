// Synthetic, deterministic data for the three report types.
import { DEALS, OWNERS, STAGES } from '../mocks/data'

export type TabId = 'sales' | 'service' | 'calendar'
export type PerId = '7d' | '30d' | 'quarter' | 'year'
export type SavedReport = { name: string; freq: string; to: string; on: boolean; tab: TabId }

export const TABS: { value: TabId; label: string }[] = [
  { value: 'sales', label: 'Sales' },
  { value: 'service', label: 'Support' },
  { value: 'calendar', label: 'Calendar' },
]
export const PERIODS: { value: PerId; label: string; nBuckets: number; factor: number; longLabel: string }[] = [
  { value: '7d', label: '7 days', nBuckets: 7, factor: 0.25, longLabel: 'Last 7 days' },
  { value: '30d', label: '30 days', nBuckets: 10, factor: 1, longLabel: 'Last 30 days' },
  { value: 'quarter', label: 'Quarter', nBuckets: 12, factor: 3, longLabel: 'Last quarter' },
  { value: 'year', label: 'Year', nBuckets: 12, factor: 12, longLabel: 'Last 12 months' },
]

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov']

/** Readable labels for the chart axis, by period. */
export function bucketLabels(per: PerId): string[] {
  const now = new Date(2026, 10, 17) // Nov 17, 2026 — demo date
  const add = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
  if (per === '7d') {
    return Array.from({ length: 7 }, (_, i) => DAYS[add(now, i - 6).getDay()])
  }
  if (per === '30d') {
    return Array.from({ length: 10 }, (_, i) => { const d = add(now, (i - 9) * 3); return `${MONTHS[(d.getMonth() + 1) % 12]} ${d.getDate()}` })
  }
  if (per === 'quarter') {
    return Array.from({ length: 12 }, (_, i) => { const d = add(now, (i - 11) * 7); return `${MONTHS[(d.getMonth() + 1) % 12]} ${d.getDate()}` })
  }
  return MONTHS
}

const rnd = (i: number, s: number) => {
  const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453
  return x - Math.floor(x)
}

/** Deterministic series that adds up to `total`, with noise by period and seed. */
export function series(total: number, perIdx: number, seed: number, nBuckets: number): number[] {
  const raw: number[] = []
  for (let i = 0; i < nBuckets; i++) raw.push(0.65 + rnd(i + perIdx * 20, seed) * 0.6 + i * 0.02)
  const sum = raw.reduce((a, b) => a + b, 0)
  return raw.map((v) => (v / sum) * total)
}

/** Factor applied to the metrics when a specific owner is filtered. */
export const ownerFactor = (owner: string) => (owner ? 0.28 : 1)

export const SAVED_INITIAL: SavedReport[] = [
  { name: 'Weekly sales summary', freq: 'Every Monday, 08:00', to: 'Leadership (3 people)', on: true, tab: 'sales' },
  { name: 'Support: response time and CSAT', freq: 'Daily, 18:00', to: 'Support team', on: true, tab: 'service' },
  { name: 'Calendar show-up rate', freq: 'Monthly, day 1', to: 'Helena Duarte', on: false, tab: 'calendar' },
]

/** Total pipeline revenue (won deals), used as the base for Sales. */
export const baseWonRevenue = DEALS.filter((d) => d.stage === 'won').reduce((a, d) => a + d.value, 0)

/** Pipeline total by owner (all stages). */
export function pipelinePerOwner(owner: string) {
  const list = owner ? OWNERS.filter((o) => o.value === owner) : OWNERS
  return list.map((o) => ({ owner: o, value: DEALS.filter((d) => d.owner === o.value).reduce((a, d) => a + d.value, 0) }))
}

/** Deal count by stage, limited to the chosen owner. */
export function stageCounts(owner: string) {
  return STAGES.map((g) => ({ stage: g, count: DEALS.filter((d) => d.stage === g.id && (!owner || d.owner === owner)).length }))
}

export const CHANNELS = [
  { label: 'WhatsApp', share: 52, color: '#1FA855' },
  { label: 'Instagram', share: 21, color: '#C83A75' },
  { label: 'Email', share: 17, color: '#4C7FE0' },
  { label: 'Website chat', share: 10, color: '#7D6BE8' },
]

export const APPT_TYPES = ['Meeting', 'Demo', 'Call', 'Visit', 'Follow-up']
export const APPT_STATUS = [
  { id: 'SCHEDULED', label: 'Scheduled' },
  { id: 'DONE', label: 'Completed' },
  { id: 'NO_SHOW', label: 'No-show' },
  { id: 'CANCELLED', label: 'Canceled' },
] as const
