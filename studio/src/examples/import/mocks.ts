import { CONTACTS } from '../mocks/data'

const slug = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z]/g, '')
const COMPANIES = Array.from(new Set(CONTACTS.map((c) => c.company))).sort()

export type DestKey = 'name' | 'email' | 'phone' | 'company' | 'status' | 'created'

export const DESTS: { k: DestKey; label: string; req: boolean; alias: string[] }[] = [
  { k: 'name', label: 'Name', req: true, alias: ['name', 'full_name', 'customer', 'contact', 'nome', 'nome_completo'] },
  { k: 'email', label: 'Email', req: true, alias: ['email', 'e_mail', 'mail', 'email_address'] },
  { k: 'phone', label: 'Phone', req: false, alias: ['phone', 'mobile', 'tel', 'whatsapp', 'telefone'] },
  { k: 'company', label: 'Company', req: false, alias: ['company', 'organization', 'account', 'empresa'] },
  { k: 'status', label: 'Status', req: false, alias: ['status', 'stage', 'state', 'situacao'] },
  { k: 'created', label: 'Created on', req: false, alias: ['created', 'created_at', 'created_on', 'date', 'criado_em'] },
]

export const BASE_CONTACT_COUNT = CONTACTS.length

/** Sample CSV: 24 rows, 3 problem rows (missing email tld, bad date, unknown status). */
export function sampleCsv(): string {
  const names = [
    'Mariana Reyes', 'Bruno Lima', 'Carla Mendes', 'Diego Stone', 'Elisa Prado', 'Felix Anders', 'Gabriela Reed',
    'Henry Mellor', 'Isabela Torres', 'Jonah Alves', 'Karina Dorsey', 'Lucas Ferris', 'Marcus Vance',
    'Natalie Britt', 'Octavio Lins', 'Paula Sikes', 'Renata Calder', 'Sergio Paiva', 'Tania Morris',
    'Ulysses Rangel', 'Vanessa Quinn', 'Wagner Boone', 'Yara Monroe', 'Zack Fontes',
  ]
  const st = ['active', 'lead', 'customer', 'inactive']
  const lines = ['full_name;email;mobile;account;stage;created_on;notes']
  names.forEach((n, i) => {
    let email = slug(n.replace(/\s+/g, '.')) + '@' + slug(COMPANIES[i % COMPANIES.length]) + '.com'
    if (i === 4) email = 'elisa.prado@'
    let date = '2026-' + String(1 + (i % 10)).padStart(2, '0') + '-' + String(3 + i).padStart(2, '0')
    if (i === 11) date = '02/31/2026'
    const sit = i === 17 ? 'maybe' : st[i % 4]
    const phone = '(555) 01' + (i % 10) + '-' + (2200 + i * 113)
    const obs = i % 3 ? 'Came from the October event' : ''
    lines.push([n, email, phone, COMPANIES[i % COMPANIES.length], sit, date, obs].join(';'))
  })
  return lines.join('\n')
}

/** Parse a CSV: ',' or ';' delimiter, quoted fields supported. */
export function parseCsv(text: string): string[][] {
  const first = text.split(/\r?\n/)[0] ?? ''
  const del = first.split(';').length > first.split(',').length ? ';' : ','
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let q = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (q) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"'
          i++
        } else q = false
      } else cell += ch
    } else if (ch === '"') q = true
    else if (ch === del) {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cell)
      cell = ''
      if (row.some((x) => x.trim())) rows.push(row)
      row = []
    } else cell += ch
  }
  row.push(cell)
  if (row.some((x) => x.trim())) rows.push(row)
  return rows
}

export function normalizeHeader(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
}

/** Status normalizer: returns the StatusId or null. */
export function statusNorm(v: string): 'lead' | 'qual' | 'client' | 'inactive' | null {
  const n = normalizeHeader(v)
  if (['client', 'customer', 'active', 'yes', 'cliente', 'ativo'].includes(n)) return 'client'
  if (['lead', 'new', 'prospect', 'novo'].includes(n)) return 'lead'
  if (['qualified', 'qualificado'].includes(n)) return 'qual'
  if (['inactive', 'no', 'lost', 'inativo'].includes(n)) return 'inactive'
  return null
}

export function validDate(v: string): boolean {
  let y: number, m: number, d: number
  let mt: RegExpExecArray | null
  if ((mt = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v))) {
    y = +mt[1]; m = +mt[2]; d = +mt[3]
  } else if ((mt = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(v))) {
    m = +mt[1]; d = +mt[2]; y = +mt[3]
  } else return false
  const dt = new Date(y, m - 1, d)
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d
}

export function validEmail(v: string): boolean {
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v || '')
}
