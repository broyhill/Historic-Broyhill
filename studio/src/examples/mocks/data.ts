// Mock data and a mock "API" with latency to demo loading/empty/error.
export type StatusId = 'lead' | 'qual' | 'client' | 'inactive'
export type Contact = { id: string; name: string; email: string; company: string; owner: string; status: StatusId; value: number; days: number }
export type StageId = 'lead' | 'qual' | 'prop' | 'neg' | 'won'
export type Temp = 'hot' | 'warm' | 'cold'
export type Deal = { id: string; title: string; company: string; value: number; owner: string; temp: Temp; prob: number; due: string; stage: StageId }

export const OWNERS = [
  { value: 'Helena Duarte', label: 'Helena Duarte', description: 'Head of Sales', avatar: 'a' as const },
  { value: 'Caio Menezes', label: 'Caio Menezes', description: 'Account executive', avatar: 'b' as const },
  { value: 'Ada Fisher', label: 'Ada Fisher', description: 'Account executive', avatar: 'c' as const },
  { value: 'Rafael Moore', label: 'Rafael Moore', description: 'SDR', avatar: 'd' as const },
]

export const STATUSES: { value: StatusId; label: string; color: string; tone: 'neutral' | 'warning' | 'success' | 'danger' }[] = [
  { value: 'lead', label: 'Lead', color: '#8FB8F0', tone: 'neutral' },
  { value: 'qual', label: 'Qualified', color: '#F2C65A', tone: 'warning' },
  { value: 'client', label: 'Customer', color: '#4CC38A', tone: 'success' },
  { value: 'inactive', label: 'Inactive', color: '#E07F5E', tone: 'danger' },
]

export const STAGES: { id: StageId; title: string; color: string; prob: number }[] = [
  { id: 'lead', title: 'Lead', color: '#8FB8F0', prob: 10 },
  { id: 'qual', title: 'Qualified', color: '#F2C65A', prob: 30 },
  { id: 'prop', title: 'Proposal', color: '#B6A4F0', prob: 55 },
  { id: 'neg', title: 'Negotiation', color: '#F0A05A', prob: 75 },
  { id: 'won', title: 'Won', color: '#4CC38A', prob: 100 },
]

export const TEMPS: Record<Temp, { label: string; color: string }> = {
  hot: { label: 'Hot', color: '#E5484D' },
  warm: { label: 'Warm', color: '#F2A93B' },
  cold: { label: 'Cold', color: '#5B8DEF' },
}

const COMPANIES = ['Palmera Group', 'Stonebrook Ltd.', 'Mesa Verde', 'Juniper & Co.', 'Harbor Loft', 'Cedar Ridge', 'Alder & Co.', 'Linden Labs', 'Olivar Farms', 'Glass Pavilion', 'Duna Home', 'Northway Freight', 'Atlas Health', 'Pinecrest Tech', 'Ventura Foods', 'Marea Insurance', 'Boreal Edu', 'Quartz Finance']
const FIRST = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Felix', 'Gabriela', 'Henry', 'Isabela', 'Jonah', 'Karina', 'Lucas', 'Mariana', 'Nicolas', 'Olivia', 'Pedro', 'Rafaela', 'Samuel', 'Tatiana', 'Vincent', 'Yasmin', 'Roman', 'Leticia', 'Marcelo']
const LAST = ['Reyes', 'Lima', 'Costa', 'Allen', 'Fisher', 'Rivera', 'Carver', 'Gomez', 'Martin', 'Archer', 'Barnes', 'Stone', 'Moore', 'Taylor', 'Cardenas', 'Nolan']

const rnd = (i: number, s: number) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x) }
const slug = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z]/g, '')

export const CONTACTS: Contact[] = Array.from({ length: 128 }, (_, i) => {
  const first = FIRST[i % FIRST.length], last = LAST[(i * 7 + 3) % LAST.length], company = COMPANIES[(i * 5) % COMPANIES.length]
  return {
    id: `c${i}`,
    name: `${first} ${last}`,
    email: `${slug(first)}.${slug(last)}@${slug(company)}.com`,
    company,
    owner: OWNERS[i % 4].value,
    status: STATUSES[Math.floor(rnd(i, 8) * 4)].value,
    value: (2 + Math.round(rnd(i, 21) * 48)) * 1000,
    days: Math.floor(rnd(i, 9) * 40),
  }
})

const TITLES = ['Business plan · 40 seats', 'Annual renewal', 'Expansion · 15 seats', 'New contract', 'Setup and training', 'Upgrade to Enterprise', 'Pro plan · 12 seats', 'Automation module', 'ERP integration', 'Onboarding consulting']
const DIST: StageId[] = ['lead', 'lead', 'lead', 'lead', 'lead', 'qual', 'qual', 'qual', 'qual', 'prop', 'prop', 'prop', 'prop', 'neg', 'neg', 'neg', 'neg', 'won', 'won', 'won']
export const DEALS: Deal[] = DIST.map((stage, i) => ({
  id: `k${i}`,
  title: TITLES[i % TITLES.length],
  company: COMPANIES[(i * 7) % COMPANIES.length],
  value: (8 + Math.round(rnd(i, 41) * 90)) * 1000,
  owner: OWNERS[i % 4].value,
  temp: (['hot', 'warm', 'cold'] as const)[Math.floor(rnd(i, 42) * 3)],
  prob: stage === 'won' ? 100 : STAGES.find((s) => s.id === stage)!.prob + Math.round(rnd(i, 43) * 10),
  due: `${i % 3 === 0 ? 'Dec' : 'Nov'} ${1 + ((i * 5) % 28)}`,
  stage,
}))

export type ContactQuery = { q: string; status: string; owner: string; sort: { key: string; dir: 'asc' | 'desc' } | null; page: number; pageSize: number }

/** Mock "API": filters, sorts and paginates on the "server" with latency. Use ?state=error to simulate a failure. */
export async function fetchContacts(p: ContactQuery): Promise<{ rows: Contact[]; total: number }> {
  await new Promise((r) => setTimeout(r, 450))
  if (new URLSearchParams(location.search).get('state') === 'error') throw new Error('Simulated failure')
  const t = slug(p.q)
  let rows = CONTACTS.filter((c) => (!t || slug(`${c.name}${c.email}${c.company}`).includes(t)) && (!p.status || c.status === p.status) && (!p.owner || c.owner === p.owner))
  if (p.sort) {
    const { key, dir } = p.sort
    rows = [...rows].sort((a, b) => {
      const x = a[key as keyof Contact], y = b[key as keyof Contact]
      return (x > y ? 1 : x < y ? -1 : 0) * (dir === 'asc' ? 1 : -1)
    })
  }
  return { rows: rows.slice((p.page - 1) * p.pageSize, p.page * p.pageSize), total: rows.length }
}

export const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export const ago = (d: number) => (d === 0 ? 'Today' : d === 1 ? 'Yesterday' : `${d} days ago`)
