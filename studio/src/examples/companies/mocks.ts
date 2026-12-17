// Mock company data. The base list is deterministic for the demo.
import { OWNERS } from '../mocks/data'

export type CoStatus = 'Customer' | 'Prospect' | 'Inactive'

export type Company = {
  id: string
  name: string
  segment: string
  city: string
  color: string
  health: number
  mrr: number
  owner: string
  status: CoStatus
  since: string
  site: string
  cnpj: string
}

const NAMES = [
  'Palmera Group', 'Stonebrook Ltd.', 'Mesa Verde', 'Juniper & Co.', 'Harbor Loft', 'Cedar Ridge',
  'Alder & Co.', 'Linden Labs', 'Olivar Farms', 'Glass Pavilion', 'Duna Home', 'Northway Freight',
  'Atlas Health', 'Pinecrest Tech', 'Ventura Foods', 'Marea Insurance', 'Boreal Edu', 'Quartz Finance',
]
export const SEGMENTS = ['Technology', 'Healthcare', 'Retail', 'Education', 'Financial services', 'Logistics', 'Agribusiness', 'Real estate']
const CITIES = ['San Francisco', 'Los Angeles', 'Boston', 'Chicago', 'Portland', 'Denver', 'Austin', 'Miami']
const COLORS = ['#4C7FE0', '#1FA855', '#C83A75', '#D98A1F', '#7D6BE8', '#0F766E', '#D9483B', '#2FA6A0', '#8A6F4E']
const SINCE = ['Mar 2023', 'Aug 2023', 'Jan 2024', 'Jun 2024', 'Oct 2024', 'Feb 2025']

const rnd = (i: number, s: number) => {
  const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453
  return x - Math.floor(x)
}
const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '')

export const INITIAL_COMPANIES: Company[] = NAMES.map((name, i) => {
  const health = Math.round(25 + rnd(i, 51) * 73)
  const status: CoStatus = health < 35 ? 'Inactive' : rnd(i, 53) < 0.25 ? 'Prospect' : 'Customer'
  return {
    id: `co${i}`,
    name,
    segment: SEGMENTS[i % SEGMENTS.length],
    city: CITIES[(i * 3) % CITIES.length],
    color: COLORS[i % COLORS.length],
    health,
    mrr: status === 'Customer' ? (1 + Math.round(rnd(i, 52) * 14)) * 800 : 0,
    owner: OWNERS[i % OWNERS.length].value,
    status,
    since: SINCE[i % SINCE.length],
    site: `${slug(name)}.com`,
    cnpj: `${10 + i}-${String(3100200 + i * 7013)}`,
  }
})

export const healthColor = (h: number) => (h >= 70 ? '#2FA36B' : h >= 45 ? '#D9962A' : '#E5484D')
export const healthLabel = (h: number) => (h >= 70 ? 'Healthy' : h >= 45 ? 'Needs attention' : 'At risk')
export const statusTone = (s: CoStatus): 'success' | 'warning' | 'danger' =>
  s === 'Customer' ? 'success' : s === 'Prospect' ? 'warning' : 'danger'

/** Deterministic hex color for a new company created by the user. */
export const nextColor = (i: number) => COLORS[i % COLORS.length]

/** Predictable fake tax ID for a new company. */
export const fakeCnpj = (i: number) =>
  `${50 + i}-${String(3300400 + i * 7013)}`
