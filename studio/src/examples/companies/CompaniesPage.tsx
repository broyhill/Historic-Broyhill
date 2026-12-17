import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { Plus, Search, Upload } from 'lucide-react'
import {
  Avatar, Badge, Button, DataTable, Dialog, EmptyState, Field, GlassCard, Input, SegmentedControl, Select, Sheet, cn, initials, toast,
  type Column, type SortState,
} from '@/ui'
import { CONTACTS, DEALS, OWNERS, STAGES, type Deal, type StageId } from '../mocks/data'
import {
  INITIAL_COMPANIES, SEGMENTS, fakeCnpj, healthColor, healthLabel, nextColor, statusTone,
  type Company,
} from './mocks'

type ViewMode = 'grid' | 'table'
type HealthFilter = '' | 'good' | 'mid' | 'bad'

const short = (n: number) => (n ? `$${(n / 1e3).toLocaleString('en-US', { maximumFractionDigits: 1 })}k` : '—')

/** Companies: cards or table, inline filters, record in a side panel and "New company" in a dialog. */
export default function CompaniesPage() {
  const nav = useNavigate()
  const [companies, setCompanies] = useState<Company[]>(INITIAL_COMPANIES)
  const [q, setQ] = useState('')
  const [seg, setSeg] = useState('')
  const [health, setHealth] = useState<HealthFilter>('')
  const [view, setView] = useState<ViewMode>('grid')
  const [sort, setSort] = useState<SortState>({ key: 'mrr', dir: 'desc' })
  const [openId, setOpenId] = useState<string | null>(null)
  const [showNew, setShowNew] = useState(false)

  const contactsBy = useMemo(() => {
    const m: Record<string, number> = {}
    CONTACTS.forEach((c) => { m[c.company] = (m[c.company] ?? 0) + 1 })
    return m
  }, [])

  const dealsBy = useMemo(() => {
    const m: Record<string, Deal[]> = {}
    DEALS.forEach((d) => { (m[d.company] ??= []).push(d) })
    return m
  }, [])

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase()
    let rows = companies.filter((c) => {
      if (t && !`${c.name} ${c.city}`.toLowerCase().includes(t)) return false
      if (seg && c.segment !== seg) return false
      if (health === 'good' && c.health < 70) return false
      if (health === 'mid' && (c.health < 45 || c.health >= 70)) return false
      if (health === 'bad' && c.health >= 45) return false
      return true
    })
    if (sort) {
      const { key, dir } = sort
      rows = [...rows].sort((a, b) => {
        const x = a[key as keyof Company]
        const y = b[key as keyof Company]
        return (x > y ? 1 : x < y ? -1 : 0) * (dir === 'asc' ? 1 : -1)
      })
    }
    return rows
  }, [companies, q, seg, health, sort])

  const nClients = companies.filter((c) => c.status === 'Customer').length
  const totalMrr = companies.reduce((a, c) => a + c.mrr, 0)
  const avgHealth = Math.round(companies.reduce((a, c) => a + c.health, 0) / Math.max(1, companies.length))
  const nRisk = companies.filter((c) => c.health < 45).length

  const current = companies.find((c) => c.id === openId) ?? null
  const currentPeople = current ? CONTACTS.filter((c) => c.company === current.name) : []
  const currentDeals = current ? dealsBy[current.name] ?? [] : []
  const currentOpen = currentDeals.filter((d) => d.stage !== 'won').reduce((a, d) => a + d.value, 0)
  const stageById = Object.fromEntries(STAGES.map((s) => [s.id, s])) as Record<StageId, (typeof STAGES)[number]>

  const addCompany = (data: { name: string; segment: string; city: string; site: string }) => {
    const i = companies.length
    const health0 = 72
    const c: Company = {
      id: `co-new-${Date.now()}`,
      name: data.name,
      segment: data.segment,
      city: data.city,
      color: nextColor(i),
      health: health0,
      mrr: 0,
      owner: OWNERS[i % OWNERS.length].value,
      status: 'Prospect',
      since: 'Nov 2026',
      site: data.site || `${data.name.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`,
      cnpj: fakeCnpj(i),
    }
    setCompanies((all) => [c, ...all])
    setShowNew(false)
    toast(`Company created: ${c.name}`)
  }

  const columns: Column<Company>[] = [
    {
      key: 'name',
      header: 'Company',
      sortable: true,
      cell: (c) => (
        <button type="button" onClick={() => setOpenId(c.id)} className="flex max-w-[44vw] items-center gap-2.5 text-left sm:max-w-none">
          <span className="grid size-8 shrink-0 place-items-center rounded-[9px] text-[11px] font-semibold text-white" style={{ background: c.color }} aria-hidden>{initials(c.name)}</span>
          <span className="min-w-0"><b className="block truncate font-medium">{c.name}</b><span className="text-xs text-fg-3">{c.city}</span></span>
        </button>
      ),
    },
    { key: 'segment', header: 'Segment', hideBelow: 'md', cell: (c) => c.segment },
    { key: 'status', header: 'Status', cell: (c) => <Badge tone={statusTone(c.status)}>{c.status}</Badge> },
    {
      key: 'health',
      header: 'Health',
      sortable: true,
      hideBelow: 'sm',
      cell: (c) => (
        <span className="flex items-center gap-2">
          <span className="block h-1.5 w-20 overflow-hidden rounded-full bg-g3" aria-hidden><i className="block h-full rounded-full" style={{ width: `${c.health}%`, background: healthColor(c.health) }} /></span>
          <b className="tabular-nums" style={{ color: healthColor(c.health) }}>{c.health}</b>
        </span>
      ),
    },
    { key: 'mrr', header: 'MRR', sortable: true, align: 'right', hideBelow: 'md', cell: (c) => short(c.mrr) },
    { key: 'contacts', header: 'Contacts', align: 'right', hideBelow: 'lg', cell: (c) => contactsBy[c.name] ?? 0 },
    { key: 'owner', header: 'Owner', hideBelow: 'lg', cell: (c) => <span className="flex items-center gap-2"><Avatar name={c.owner} size="xs" />{c.owner}</span> },
  ]

  return (
    <>
      <header className="stagger flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] text-fg-3">CRM · {companies.length} accounts</p>
          <h1 className="my-1 text-2xl font-medium tracking-tight sm:text-[32px]">Companies</h1>
          <p className="max-w-xl text-[13.5px] text-fg-2">Accounts, segments and health for every customer. View as cards or as a table.</p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <Button className="flex-1 sm:flex-none" icon={<Upload className="size-4" />} onClick={() => nav('/contacts/import')}>Import</Button>
          <Button className="flex-1 sm:flex-none" variant="primary" icon={<Plus className="size-4" />} onClick={() => setShowNew(true)}>New company</Button>
        </div>
      </header>

      <div className="stagger grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <GlassCard lift><span className="text-xs text-fg-2">Companies</span><div className="my-2 text-[26px] font-medium tabular-nums">{companies.length}</div><Badge tone="success">+3 this month</Badge></GlassCard>
        <GlassCard lift><span className="text-xs text-fg-2">Active customers</span><div className="my-2 text-[26px] font-medium tabular-nums">{nClients}</div><Badge>{Math.round((nClients / Math.max(1, companies.length)) * 100)}% of total</Badge></GlassCard>
        <GlassCard lift><span className="text-xs text-fg-2">Accounts MRR</span><div className="my-2 text-[26px] font-medium tabular-nums">{short(totalMrr)}</div><Badge tone="success">+4.2% this month</Badge></GlassCard>
        <GlassCard lift><span className="text-xs text-fg-2">Average health</span><div className="my-2 text-[26px] font-medium tabular-nums">{avgHealth}</div><Badge tone={nRisk ? 'danger' : 'success'}>{nRisk} at risk</Badge></GlassCard>
      </div>

      <GlassCard className="z-[4]" padding="sm">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="min-w-0 flex-[1_1_240px]">
            <Input type="search" placeholder="Search company or city…" aria-label="Search company or city" icon={<Search className="size-4" />} value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <div className="min-w-[150px] flex-1 sm:w-48 sm:flex-none">
              <Select
                size="sm"
                searchable
                searchPlaceholder="Search segment…"
                aria-label="Filter by segment"
                value={seg}
                onChange={setSeg}
                placeholder="Segment"
                options={[{ value: '', label: 'All segments' }, ...SEGMENTS.map((s) => ({ value: s, label: s, description: `${companies.filter((c) => c.segment === s).length} in this segment` }))]}
                renderValue={(s) => (s[0]?.value ? s[0].label : null)}
              />
            </div>
            <div className="min-w-[150px] flex-1 sm:w-48 sm:flex-none">
              <Select
                size="sm"
                aria-label="Filter by health"
                value={health}
                onChange={(v) => setHealth(v as HealthFilter)}
                placeholder="Health"
                options={[
                  { value: '', label: 'Any health' },
                  { value: 'good', label: 'Healthy', description: '70 or above', color: '#2FA36B' },
                  { value: 'mid', label: 'Needs attention', description: '45 a 69', color: '#D9962A' },
                  { value: 'bad', label: 'At risk', description: 'below 45', color: '#E5484D' },
                ]}
                renderValue={(s) => (s[0]?.value ? s[0].label : null)}
              />
            </div>
            <SegmentedControl<ViewMode>
              aria-label="View mode"
              value={view}
              onChange={setView}
              options={[{ value: 'grid', label: 'Cards' }, { value: 'table', label: 'Table' }]}
            />
          </div>
        </div>
      </GlassCard>

      {filtered.length === 0 ? (
        <GlassCard>
          <EmptyState
            title="No companies found"
            description="Adjust your search or filters."
            action={<Button size="sm" onClick={() => { setQ(''); setSeg(''); setHealth('') }}>Clear filters</Button>}
          />
        </GlassCard>
      ) : view === 'grid' ? (
        <div className="stagger grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((c, i) => {
            const n = contactsBy[c.name] ?? 0
            const dCount = (dealsBy[c.name] ?? []).length
            return (
              <GlassCard key={c.id} lift className="flex flex-col gap-3" style={{ animationDelay: `${Math.min(i * 35, 500)}ms` }}>
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-[11px] text-[13px] font-semibold text-white" style={{ background: c.color }} aria-hidden>{initials(c.name)}</span>
                  <button type="button" onClick={() => setOpenId(c.id)} className="min-w-0 flex-1 text-left">
                    <b className="block truncate font-medium hover:text-ink">{c.name}</b>
                    <span className="block truncate text-xs text-fg-3">{c.segment} · {c.city}</span>
                  </button>
                  <Badge tone={statusTone(c.status)}>{c.status}</Badge>
                </div>
                <div>
                  <div className="mb-1 flex items-center justify-between text-[11.5px]"><span className="text-fg-3">Account health</span><b className="tabular-nums" style={{ color: healthColor(c.health) }}>{c.health}</b></div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-g3" aria-hidden><i className="block h-full origin-left rounded-full [animation:grow-x_.9s_var(--ease-out-expo)_both]" style={{ width: `${c.health}%`, background: healthColor(c.health), animationDelay: `${Math.min(i * 35, 500)}ms` }} /></div>
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-[12.5px]">
                  <div className="rounded-[12px] bg-g2 p-2.5"><span className="text-xs text-fg-3">MRR</span><div className="font-semibold tabular-nums">{short(c.mrr)}</div></div>
                  <div className="rounded-[12px] bg-g2 p-2.5"><span className="text-xs text-fg-3">Contacts</span><div className="font-semibold tabular-nums">{n}</div></div>
                </div>
                <div className="flex items-center justify-between text-xs text-fg-3">
                  <span className="flex min-w-0 items-center gap-2"><Avatar name={c.owner} size="xs" /><span className="truncate">{c.owner}</span></span>
                  <span>{dCount} deal(s)</span>
                </div>
              </GlassCard>
            )
          })}
        </div>
      ) : (
        <GlassCard padding="sm">
          <DataTable caption="Companies" columns={columns} rows={filtered} getId={(c) => c.id} sort={sort} onSortChange={setSort} />
        </GlassCard>
      )}

      <Sheet
        open={!!current}
        onOpenChange={(o) => !o && setOpenId(null)}
        title={current?.name ?? ''}
        description={current ? `${current.segment} · ${current.city}` : undefined}
        footer={current && (
          <>
            <Button className="flex-1" onClick={() => nav('/deals')}>View on the board</Button>
            <Button className="flex-1" variant="primary" onClick={() => nav('/calendar')}>Book a meeting</Button>
          </>
        )}
      >
        {current && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={statusTone(current.status)}>{current.status}</Badge>
              <Badge dot={healthColor(current.health)}>{healthLabel(current.health)}</Badge>
            </div>
            <div className="flex items-center gap-3">
              <span className="grid size-14 shrink-0 place-items-center rounded-[16px] text-base font-semibold text-white" style={{ background: current.color }} aria-hidden>{initials(current.name)}</span>
              <div className="min-w-0">
                <b className="block truncate text-[17px] font-medium">{current.name}</b>
                <span className="block truncate text-xs text-fg-3">{current.segment} · {current.city}</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-[12px] bg-g2 p-2.5"><span className="text-xs text-fg-3">MRR</span><div className="font-semibold tabular-nums">{short(current.mrr)}</div></div>
              <div className="rounded-[12px] bg-g2 p-2.5"><span className="text-xs text-fg-3">Health</span><div className="font-semibold tabular-nums" style={{ color: healthColor(current.health) }}>{current.health} / 100</div></div>
              <div className="rounded-[12px] bg-g2 p-2.5"><span className="text-xs text-fg-3">Contacts</span><div className="font-semibold tabular-nums">{currentPeople.length}</div></div>
              <div className="rounded-[12px] bg-g2 p-2.5"><span className="text-xs text-fg-3">Open</span><div className="font-semibold tabular-nums">{short(currentOpen)}</div></div>
            </div>
            <div>
              {[
                ['Tax ID', current.cnpj],
                ['Website', current.site],
                ['Owner', current.owner],
                ['Customer since', current.since],
              ].map(([k, v]) => (
                <div key={k} className="flex items-center justify-between border-b border-line py-2 last:border-0 text-[13px]">
                  <span className="text-fg-3">{k}</span>
                  <b className="truncate pl-2 font-medium">{v}</b>
                </div>
              ))}
            </div>
            <section>
              <div className="mb-1.5 flex items-center justify-between"><h4 className="m-0 text-[13px] font-medium">Contacts</h4><button type="button" className="text-xs text-ink hover:underline" onClick={() => nav('/contacts/new')}>+ New</button></div>
              {currentPeople.length === 0 ? (
                <p className="text-xs text-fg-3">No linked contacts.</p>
              ) : (
                <ul className="flex flex-col">
                  {currentPeople.slice(0, 6).map((p) => (
                    <li key={p.id}>
                      <button type="button" onClick={() => nav(`/contacts/${p.id}`)} className="flex w-full items-center gap-2.5 border-b border-line py-2 text-left last:border-0">
                        <Avatar name={p.name} size="sm" />
                        <span className="min-w-0 flex-1"><b className="block truncate text-[13px] font-medium">{p.name}</b><span className="block truncate text-xs text-fg-3">{p.email}</span></span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section>
              <div className="mb-1.5 flex items-center justify-between"><h4 className="m-0 text-[13px] font-medium">Deals</h4><button type="button" className="text-xs text-ink hover:underline" onClick={() => nav('/deals')}>+ New</button></div>
              {currentDeals.length === 0 ? (
                <p className="text-xs text-fg-3">No deals.</p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {currentDeals.map((d) => {
                    const st = stageById[d.stage]
                    return (
                      <li key={d.id} className={cn('flex items-center gap-2 rounded-[11px] bg-g2 px-2.5 py-2')}>
                        <span className="size-2 shrink-0 rounded-full" style={{ background: st.color }} aria-hidden />
                        <span className="min-w-0 flex-1"><b className="block truncate text-[13px] font-medium">{d.title}</b><span className="block truncate text-xs text-fg-3">{st.title} · {d.prob}%</span></span>
                        <b className="whitespace-nowrap text-[13px] font-semibold tabular-nums">{short(d.value)}</b>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          </>
        )}
      </Sheet>

      <NewCompanyDialog
        open={showNew}
        onOpenChange={setShowNew}
        existingNames={companies.map((c) => c.name.toLowerCase())}
        onCreate={addCompany}
      />
    </>
  )
}

function NewCompanyDialog({
  open,
  onOpenChange,
  existingNames,
  onCreate,
}: {
  open: boolean
  onOpenChange: (o: boolean) => void
  existingNames: string[]
  onCreate: (c: { name: string; segment: string; city: string; site: string }) => void
}) {
  const [name, setName] = useState('')
  const [segment, setSegment] = useState('Technology')
  const [city, setCity] = useState('')
  const [site, setSite] = useState('')
  const [err, setErr] = useState<string | null>(null)

  const reset = () => { setName(''); setSegment('Technology'); setCity(''); setSite(''); setErr(null) }

  const submit = () => {
    const trimmed = name.trim()
    if (!trimmed) { setErr('Enter a name.'); return }
    if (existingNames.includes(trimmed.toLowerCase())) { setErr('A company with this name already exists.'); return }
    onCreate({ name: trimmed, segment, city: city.trim(), site: site.trim() })
    reset()
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => { onOpenChange(o); if (!o) reset() }}
      title="New company"
      description="Create an account to link contacts and deals."
      footer={
        <>
          <Button onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="primary" onClick={submit}>Create company</Button>
        </>
      }
    >
      <form onSubmit={(e) => { e.preventDefault(); submit() }} className="flex flex-col gap-0.5">
        <Field label="Company name" required error={err ?? undefined}>
          <Input value={name} onChange={(e) => { setName(e.target.value); setErr(null) }} placeholder="Legal or trade name" autoFocus />
        </Field>
        <div className="grid gap-0.5 sm:grid-cols-2 sm:gap-3">
          <Field label="Segment">
            <Select
              searchable
              searchPlaceholder="Search segment…"
              value={segment}
              onChange={setSegment}
              options={SEGMENTS.map((s) => ({ value: s, label: s }))}
              renderValue={(s) => s[0]?.label ?? null}
            />
          </Field>
          <Field label="City">
            <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="City" />
          </Field>
        </div>
        <Field label="Website">
          <Input value={site} onChange={(e) => setSite(e.target.value)} placeholder="company.com" />
        </Field>
        <button type="submit" hidden aria-hidden tabIndex={-1} />
      </form>
    </Dialog>
  )
}
