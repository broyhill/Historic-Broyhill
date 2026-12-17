import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Copy, EllipsisVertical, Eye, Mail, Plus, ScanText, Search, Trash2, Upload } from 'lucide-react'
import {
  Avatar, Badge, Button, DataTable, EmptyState, ErrorState, GlassCard, IconButton, Input, LiveIndicator, Menu, Pagination, Select, Skeleton, toast,
  type Column, type SortState,
} from '@/ui'
import { OWNERS, STATUSES, ago, fetchContacts, money, type Contact } from '../mocks/data'
import { AgentCell } from './AgentCell'
import { FromDocumentDialog } from './FromDocumentDialog'

/** Record list: filters in the URL (shareable), data through TanStack Query, 4 states. */
export default function ContactsPage() {
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const q = params.get('q') ?? ''
  const status = params.get('status') ?? ''
  const owner = params.get('owner') ?? ''
  const page = Number(params.get('page') ?? 1)
  const pageSize = Number(params.get('per') ?? 10)
  const [sort, setSort] = useState<SortState>({ key: 'days', dir: 'asc' })
  const [selected, setSelected] = useState<string[]>([])
  const [approved, setApproved] = useState<string[]>([])
  const docOpen = params.get('doc') === '1'
  const setDoc = (o: boolean) => set({ doc: o ? '1' : '' })

  const set = (patch: Record<string, string | number>) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => (v === '' || v === 1 && k === 'page' ? next.delete(k) : next.set(k, String(v))))
    setParams(next, { replace: true })
  }

  const query = useQuery({
    queryKey: ['contacts', { q, status, owner, sort, page, pageSize }],
    queryFn: () => fetchContacts({ q, status, owner, sort, page, pageSize }),
    placeholderData: keepPreviousData,
  })

  const statusBy = Object.fromEntries(STATUSES.map((s) => [s.value, s]))
  const columns: Column<Contact>[] = [
    { key: 'name', header: 'Name', sortable: true, cell: (c) => (
      <button type="button" className="flex max-w-[44vw] items-center gap-2.5 text-left sm:max-w-none" onClick={() => nav(`/contacts/${c.id}`)}>
        <Avatar name={c.name} size="sm" />
        <span className="min-w-0"><b className="block truncate font-medium">{c.name}</b><span className="text-xs text-fg-3 max-sm:hidden">{c.email}</span></span>
      </button>
    ) },
    { key: 'company', header: 'Company', sortable: true, hideBelow: 'sm', cell: (c) => c.company },
    { key: 'owner', header: 'Owner', hideBelow: 'md', cell: (c) => <span className="flex items-center gap-2"><Avatar name={c.owner} size="xs" />{c.owner}</span> },
    { key: 'status', header: 'Status', cell: (c) => <Badge tone={statusBy[c.status].tone} dot={statusBy[c.status].color}>{statusBy[c.status].label}</Badge> },
    { key: 'value', header: 'Value', sortable: true, align: 'right', hideBelow: 'md', cell: (c) => money(c.value) },
    { key: 'agent', header: 'Agent', hideBelow: 'lg', cell: (c) => <AgentCell index={Number(c.id.slice(1))} name={c.name} approved={approved.includes(c.id)} onApprove={() => { setApproved((a) => [...a, c.id]); toast(`Approved for ${c.name}`) }} /> },
    { key: 'days', header: 'Last activity', sortable: true, hideBelow: '2xl', cell: (c) => <span className="text-fg-2">{ago(c.days)}</span> },
    { key: 'actions', header: <span className="sr-only">Actions</span>, width: '52px', cell: (c) => (
      <Menu
        label={`Actions for ${c.name}`}
        trigger={<IconButton size="sm" label={`Actions for ${c.name}`} icon={<EllipsisVertical className="size-4" />} />}
        items={[
          { label: 'View record', icon: <Eye className="size-4" />, onSelect: () => nav(`/contacts/${c.id}`) },
          { label: 'Duplicate', icon: <Copy className="size-4" />, onSelect: () => toast('Contact duplicated') },
          { label: 'Send email', icon: <Mail className="size-4" />, onSelect: () => toast(`Draft to ${c.email}`) },
          'separator',
          { label: 'Delete', icon: <Trash2 className="size-4" />, danger: true, onSelect: () => toast(`${c.name} deleted`) },
        ]}
      />
    ) },
  ]

  return (
    <>
      <header className="stagger flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2.5 text-[12.5px] text-fg-3">CRM <LiveIndicator /></p>
          <h1 className="my-1 text-2xl font-medium tracking-tight sm:text-[32px]">Contacts</h1>
          <p className="text-[13.5px] text-fg-2">Filter, search and act in bulk. Filters live in the URL.</p>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Button className="flex-1 sm:flex-none" icon={<ScanText className="size-4" />} onClick={() => setDoc(true)}>Read document</Button>
          <Button className="flex-1 sm:flex-none" icon={<Upload className="size-4" />} onClick={() => nav('/contacts/import')}>Import CSV</Button>
          <Button className="flex-1 sm:flex-none" variant="primary" icon={<Plus className="size-4" />} onClick={() => nav('/contacts/new')}>New contact</Button>
        </div>
      </header>

      <GlassCard className="z-[4]">
        <div className="mb-3 flex flex-wrap items-center gap-2.5">
          <div className="min-w-0 flex-[1_1_260px]">
            <Input type="search" placeholder="Search by name, email or company…" aria-label="Search contacts" icon={<Search className="size-4" />} value={q} onChange={(e) => set({ q: e.target.value, page: 1 })} />
          </div>
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <div className="min-w-[140px] flex-1 sm:w-44 sm:flex-none">
              <Select size="sm" aria-label="Filter by status" value={status} onChange={(v) => set({ status: v, page: 1 })} placeholder="Status" options={[{ value: '', label: 'Any status' }, ...STATUSES.map((s) => ({ value: s.value, label: s.label, color: s.color }))]} renderValue={(s) => (s[0]?.value ? s[0].label : null)} />
            </div>
            <div className="min-w-[140px] flex-1 sm:w-48 sm:flex-none">
              <Select size="sm" searchable searchPlaceholder="Search owner…" aria-label="Filter by owner" value={owner} onChange={(v) => set({ owner: v, page: 1 })} placeholder="Owner" options={[{ value: '', label: 'All', description: 'Any owner' }, ...OWNERS]} renderValue={(s) => (s[0]?.value ? s[0].label : null)} />
            </div>
          </div>
        </div>

        {selected.length > 0 && (
          <div className="mb-3 flex flex-wrap items-center gap-2.5 rounded-xl bg-accent px-3 py-2 text-[13px] font-medium text-accent-fg animate-rise">
            <span className="flex-1">{selected.length} selected</span>
            <Button size="sm" variant="ghost" className="bg-black/10 text-accent-fg" onClick={() => { toast(`${selected.length} exported`); setSelected([]) }}>Export</Button>
            <Button size="sm" variant="ghost" className="bg-black/10 text-accent-fg" onClick={() => setSelected([])}>Clear</Button>
          </div>
        )}

        {query.isPending ? (
          <div className="grid gap-2" aria-busy>{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : query.isError ? (
          <ErrorState message="Could not load contacts." onRetry={() => query.refetch()} />
        ) : query.data.total === 0 ? (
          <EmptyState title="No contacts found" description="Adjust your search or filters." action={<Button size="sm" onClick={() => setParams({}, { replace: true })}>Clear filters</Button>} />
        ) : (
          <>
            <DataTable caption="Contacts" columns={columns} rows={query.data.rows} getId={(c) => c.id} sort={sort} onSortChange={setSort} selected={selected} onSelectedChange={setSelected} />
            <Pagination page={page} pageSize={pageSize} total={query.data.total} onPageChange={(p) => set({ page: p })} onPageSizeChange={(s) => set({ per: s, page: 1 })} />
          </>
        )}
      </GlassCard>

      <FromDocumentDialog open={docOpen} onOpenChange={setDoc} />
    </>
  )
}
