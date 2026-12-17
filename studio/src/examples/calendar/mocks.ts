// Mock calendar data — team, statuses and pseudo-random event generation.
// Today is fixed at 2026-11-17 and the week starts on Monday.
import { OWNERS } from '../mocks/data'

export const TODAY = '2026-11-17'
export const RANGE_START = '2026-10-19'
export const RANGE_END = '2026-12-27'

export type EventStatus = 'SCHEDULED' | 'CONFIRMED' | 'DONE' | 'NO_SHOW' | 'CANCELLED'

export type TeamMember = { value: string; ini: string; color: string }

export const TEAM: TeamMember[] = [
  { value: OWNERS[0].value, ini: 'HD', color: '#7AA7FF' },
  { value: OWNERS[1].value, ini: 'CM', color: '#F2B33D' },
  { value: OWNERS[2].value, ini: 'AF', color: '#E58AB3' },
  { value: OWNERS[3].value, ini: 'RM', color: '#3FBFA8' },
]

export const EV_STATUS: Record<EventStatus, { label: string; color: string; tone: '' | 'ok' | 'warn' | 'bad' }> = {
  SCHEDULED: { label: 'Scheduled', color: '#7AA7FF', tone: '' },
  CONFIRMED: { label: 'Confirmed', color: '#4CC38A', tone: 'ok' },
  DONE: { label: 'Completed', color: '#2F9E6E', tone: 'ok' },
  NO_SHOW: { label: 'No-show', color: '#F2A93B', tone: 'warn' },
  CANCELLED: { label: 'Canceled', color: '#E5484D', tone: 'bad' },
}

export type CalendarEvent = {
  id: string
  date: string // YYYY-MM-DD
  start: number // minutes since 00:00
  dur: number
  owner: string
  contact: string
  company: string
  type: string
  title: string
  status: EventStatus
}

// Deterministic pseudo-random numbers.
const rnd = (i: number, s: number) => { const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453; return x - Math.floor(x) }

export const pd = (x: string) => { const a = x.split('-').map(Number); return new Date(a[0], a[1] - 1, a[2]) }
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const addD = (x: string, n: number) => { const d = pd(x); d.setDate(d.getDate() + n); return ymd(d) }
/** Monday of x's week. */
export const mondayOf = (x: string) => { const d = pd(x); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return ymd(d) }
export const hm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
export const hexA = (h: string, a: number) => {
  const n = parseInt(h.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}

const FIRST = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elisa', 'Felix', 'Gabriela', 'Henry', 'Isabela', 'Jonah', 'Karina', 'Lucas', 'Mariana', 'Nicolas', 'Olivia', 'Pedro', 'Rafaela', 'Samuel', 'Tatiana', 'Vincent', 'Yasmin', 'Roman', 'Leticia', 'Marcelo']
const LAST = ['Reyes', 'Lima', 'Costa', 'Allen', 'Fisher', 'Rivera', 'Carver', 'Gomez', 'Martin', 'Archer', 'Barnes', 'Stone', 'Moore', 'Taylor', 'Cardenas', 'Nolan']
const COMPANIES = ['Palmera Group', 'Stonebrook Ltd.', 'Mesa Verde', 'Juniper & Co.', 'Harbor Loft', 'Cedar Ridge', 'Alder & Co.', 'Linden Labs', 'Olivar Farms', 'Glass Pavilion', 'Duna Home', 'Northway Freight', 'Atlas Health', 'Pinecrest Tech', 'Ventura Foods', 'Marea Insurance', 'Boreal Edu', 'Quartz Finance']
const TYPES = ['Meeting', 'Demo', 'Call', 'Visit', 'Follow-up']
const DURATIONS = [30, 45, 60, 60, 90]

type Contact = { first: string; last: string; company: string }
const CONTACTS: Contact[] = Array.from({ length: 128 }, (_, i) => ({
  first: FIRST[i % FIRST.length],
  last: LAST[(i * 7 + 3) % LAST.length],
  company: COMPANIES[(i * 5) % COMPANIES.length],
}))

export function buildEvents(): CalendarEvent[] {
  const list: CalendarEvent[] = []
  let id = 0
  let d = RANGE_START
  while (d <= RANGE_END) {
    const wd = pd(d).getDay()
    if (wd !== 0) {
      const base = wd === 6 ? 1 : 2 + Math.floor(rnd(id, 31) * 3)
      const boost = d >= '2026-11-16' && d <= '2026-11-20' ? 3 : 0
      const n = base + boost
      for (let k = 0; k < n; k++) {
        const r = (q: number) => rnd(id * 7 + k, q)
        const start = 480 + Math.floor(r(1) * 19) * 30
        const dur = DURATIONS[Math.floor(r(2) * 5)]
        const c = CONTACTS[Math.floor(r(3) * CONTACTS.length)]
        const type = TYPES[Math.floor(r(5) * 5)]
        let st: EventStatus
        if (d < TODAY || (d === TODAY && start + dur <= 640)) {
          st = r(4) < 0.12 ? 'NO_SHOW' : r(4) < 0.18 ? 'CANCELLED' : 'DONE'
        } else {
          st = r(4) < 0.5 ? 'CONFIRMED' : r(4) < 0.94 ? 'SCHEDULED' : 'CANCELLED'
        }
        list.push({
          id: `e${id++}`,
          date: d,
          start,
          dur,
          owner: TEAM[Math.floor(r(6) * 4)].value,
          contact: `${c.first} ${c.last}`,
          company: c.company,
          type,
          title: `${type} · ${c.first}`,
          status: st,
        })
      }
    }
    d = addD(d, 1)
  }
  return list
}

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const WD_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export const WD_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
