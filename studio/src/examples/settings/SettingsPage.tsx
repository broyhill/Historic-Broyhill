import { useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import {
  ArrowDown, ArrowUp, Check, Download, Pencil, Plus, Search, Sparkles, Trash2,
} from 'lucide-react'
import {
  Avatar, Badge, Button, CardHeader, GlassCard, IconButton, Input, Progress, Select,
  SegmentedControl, cn, toast, useSlidingPill, type SelectOption,
} from '@/ui'
import { useSession } from '@/app/session'
import { TENANTS, currentTenant, useTheme, type TenantId } from '@/app/theme'
import { DEALS } from '../mocks/data'
import { useFunnel, type FunnelStage } from './funnelStore'
import {
  CURRENCIES, DEFAULT_INTEGRATIONS, INITIAL_USERS, INTEGRATIONS, LOGS, LOG_TYPES, PERMISSIONS, PLANS,
  ROLES, SEATS_TOTAL, STAGE_PALETTE, TIMEZONES,
  type IntegrationKey, type PlanKey, type Role, type UserRow,
} from './mocks'

type SectionId = 'workspace' | 'users' | 'pipeline' | 'integrations' | 'billing' | 'log'

const SECTIONS: { id: SectionId; label: string }[] = [
  { id: 'workspace', label: 'Workspace' },
  { id: 'users', label: 'Users' },
  { id: 'pipeline', label: 'Sales pipeline' },
  { id: 'integrations', label: 'Integrations' },
  { id: 'billing', label: 'Billing' },
  { id: 'log', label: 'Activity log' },
]

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default function SettingsPage() {
  const [params, setParams] = useSearchParams()
  const user = useSession((s) => s.user)
  const raw = params.get('section')
  const section: SectionId = (SECTIONS.find((s) => s.id === raw)?.id ?? 'workspace')

  const setSection = (id: SectionId) => {
    const next = new URLSearchParams(params)
    if (id === 'workspace') next.delete('section'); else next.set('section', id)
    setParams(next, { replace: true })
  }

  const tenant = useTheme((s) => s.tenant)
  const tn = currentTenant(tenant)
  const planLabel: PlanKey = (tn.plan === 'Enterprise' ? 'Business' : (tn.plan as PlanKey))

  return (
    <>
      <header className="stagger flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] text-fg-3">{tn.name} · {planLabel} plan</p>
          <h1 className="my-1 text-2xl font-medium tracking-tight sm:text-[32px]">Settings</h1>
          <p className="max-w-xl text-[13.5px] text-fg-2">
            Workspace, people, sales pipeline, integrations and billing.
          </p>
        </div>
      </header>

      <div className="stagger grid grid-cols-1 gap-3.5 lg:grid-cols-[220px_minmax(0,1fr)]">
        <SectionNav value={section} onChange={setSection} />
        <div className="grid min-w-0 gap-3.5">
          {section === 'workspace' && <WorkspaceSection />}
          {section === 'users' && <UsersSection currentName={user?.name ?? INITIAL_USERS[0].name} />}
          {section === 'pipeline' && <FunnelSection />}
          {section === 'integrations' && <IntegrationsSection />}
          {section === 'billing' && <BillingSection planLabel={planLabel} />}
          {section === 'log' && <LogSection />}
        </div>
      </div>
    </>
  )
}

/* -------- Section Nav -------- */

function SectionNav({ value, onChange }: { value: SectionId; onChange: (id: SectionId) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const pill = useSlidingPill(ref, value, 'y')
  return (
    <>
      {/* Mobile */}
      <div className="lg:hidden">
        <SegmentedControl<SectionId>
          aria-label="Settings sections"
          value={value}
          onChange={onChange}
          options={SECTIONS.map((s) => ({ value: s.id, label: s.label }))}
        />
      </div>
      {/* Desktop */}
      <GlassCard as="aside" padding="sm" className="sticky top-4 z-[5] hidden self-start lg:block">
        <nav aria-label="Settings sections" ref={ref} className="relative">
          <span
            aria-hidden
            style={pill}
            className="absolute inset-x-0 rounded-control bg-accent shadow-[0_8px_24px_-10px_var(--ac),inset_0_1px_0_rgb(255_255_255/.35)]"
          />
          {SECTIONS.map((s) => {
            const on = s.id === value
            return (
              <button
                key={s.id}
                type="button"
                data-pill-active={on}
                aria-current={on ? 'page' : undefined}
                onClick={() => onChange(s.id)}
                className={cn(
                  'relative z-10 mb-0.5 flex h-11 w-full items-center gap-3 rounded-control px-3 text-left text-[13.5px] transition-[color,background-color] delay-75 duration-300 md:h-9',
                  on ? 'font-medium text-accent-fg' : 'text-fg-2 hover:bg-g2 hover:text-fg',
                )}
              >
                <span className="flex-1 whitespace-nowrap">{s.label}</span>
              </button>
            )
          })}
        </nav>
      </GlassCard>
    </>
  )
}

/* -------- Workspace -------- */

function WorkspaceSection() {
  const { tenant, setTenant } = useTheme()
  const tn = currentTenant(tenant)
  const [name, setName] = useState(tn.name)
  const [domain, setDomain] = useState(tn.name.toLowerCase())
  const [tz, setTz] = useState('America/Los_Angeles')
  const [cur, setCur] = useState('USD')
  const [saving, setSaving] = useState(false)

  const letter = (name.trim().charAt(0) || '?').toUpperCase()

  const save = () => {
    setSaving(true)
    setTimeout(() => {
      setSaving(false)
      toast('Workspace updated')
    }, 700)
  }

  return (
    <>
      <GlassCard className="animate-rise">
        <h3 className="text-[14.5px] font-medium">Workspace</h3>
        <div className="mt-3.5 flex flex-wrap items-center gap-4 sm:flex-nowrap">
          <span className="grid size-16 shrink-0 place-items-center rounded-[18px] bg-accent text-[26px] font-semibold text-accent-fg">{letter}</span>
          <div className="min-w-0">
            <b className="block text-[13.5px] font-medium">Workspace logo</b>
            <p className="text-xs text-fg-3">Square PNG or SVG, up to 2 MB</p>
            <Button size="sm" className="mt-1.5" onClick={() => toast('Logo upload comes in the next phase')}>Upload logo</Button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-fg-2">Workspace name</span>
            <Input value={name} onChange={(e) => setName(e.target.value)} aria-label="Workspace name" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-fg-2">Address</span>
            <div className="flex items-center gap-2">
              <Input
                value={domain}
                onChange={(e) => setDomain(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                aria-label="Workspace address"
              />
              <span className="shrink-0 text-xs text-fg-3">.crmglass.app</span>
            </div>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-fg-2">Default time zone</span>
            <Select
              aria-label="Default time zone"
              searchable
              searchPlaceholder="Search city or time zone…"
              options={TIMEZONES}
              value={tz}
              onChange={setTz}
              renderValue={(s) => (s[0] ? `${s[0].label} (${s[0].description})` : null)}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-fg-2">Currency</span>
            <Select aria-label="Currency" options={CURRENCIES} value={cur} onChange={setCur} />
          </label>
        </div>

        <p className="mt-4 mb-2 text-xs text-fg-2">Workspace theme</p>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {TENANTS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTenant(t.id as TenantId)}
              className={cn(
                'lift flex min-h-[56px] items-center gap-2.5 rounded-[14px] border p-2.5 text-left transition-[transform,border-color,background-color]',
                t.id === tenant ? 'border-accent bg-soft' : 'border-line bg-g2 hover:bg-g3',
              )}
              aria-pressed={t.id === tenant}
            >
              <span className="size-5 shrink-0 rounded-full" style={{ background: t.swatch }} aria-hidden />
              <span className="min-w-0">
                <b className="block text-[13px] font-medium">{t.name}</b>
                <span className="block truncate text-[11.5px] text-fg-3">{t.description}</span>
              </span>
            </button>
          ))}
        </div>

        <div className="mt-4 flex justify-end">
          <Button variant="primary" loading={saving} onClick={save}>Save changes</Button>
        </div>
      </GlassCard>

      <GlassCard className="animate-rise border-bad/35">
        <h3 className="text-[14.5px] font-medium text-bad">Danger zone</h3>
        <div className="mt-3 flex flex-wrap items-center gap-3 border-b border-line py-2.5 last:border-0 sm:flex-nowrap">
          <div className="flex-1 min-w-0">
            <b className="block text-[13px] font-medium">Export all data</b>
            <span className="text-[11.5px] text-fg-3">CSV with contacts, companies, deals and calendar</span>
          </div>
          <Button size="sm" icon={<Download className="size-4" />} onClick={() => toast('Export started')}>Export</Button>
        </div>
        <div className="flex flex-wrap items-center gap-3 py-2.5 sm:flex-nowrap">
          <div className="flex-1 min-w-0">
            <b className="block text-[13px] font-medium">Delete workspace</b>
            <span className="text-[11.5px] text-fg-3">Removes everything permanently. This cannot be undone.</span>
          </div>
          <Button size="sm" variant="danger" onClick={() => toast('For safety, deletion is disabled in this template')}>Delete</Button>
        </div>
      </GlassCard>
    </>
  )
}

/* -------- Users -------- */

function UsersSection({ currentName }: { currentName: string }) {
  const [users, setUsers] = useState<UserRow[]>(INITIAL_USERS)
  const [invEmail, setInvEmail] = useState('')
  const [invRole, setInvRole] = useState<Role>('Sales rep')
  const [invErr, setInvErr] = useState('')

  const active = users.filter((u) => u.status === 'Active').length
  const pending = users.length - active
  const seatTxt = `${active} of ${SEATS_TOTAL} seats in use${pending ? ` · ${pending} pending invite(s)` : ''}`

  const selfIndex = useMemo(() => {
    const idx = users.findIndex((u) => u.name === currentName)
    return idx >= 0 ? idx : 0
  }, [users, currentName])

  const invite = () => {
    const em = invEmail.trim().toLowerCase()
    if (!EMAIL_RE.test(em)) { setInvErr('Enter a valid email.'); return }
    if (users.some((u) => u.email === em)) { setInvErr('This person is already in the workspace.'); return }
    const nm = (em.split('@')[0] || '').split(/[._-]/).filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join(' ') || em
    setUsers((list) => [...list, { name: nm, email: em, role: invRole, status: 'Invite sent', last: '—' }])
    setInvEmail(''); setInvErr('')
    toast(`Invite sent to ${em}`)
  }

  const changeRole = (i: number, r: Role) => {
    if (i === selfIndex && r !== 'Admin') {
      toast('Set another admin before changing your role'); return
    }
    setUsers((list) => list.map((u, j) => (j === i ? { ...u, role: r } : u)))
    toast(`${users[i].name} is now ${r}`)
  }

  const removeUser = (i: number) => {
    const u = users[i]
    setUsers((list) => list.filter((_, j) => j !== i))
    toast(`${u.name} removed from the workspace`)
  }

  return (
    <>
      <GlassCard className="animate-rise z-[6]">
        <CardHeader title="Users and permissions" description={seatTxt} />
        <div className="flex flex-wrap items-stretch gap-2">
          <div className="min-w-[200px] flex-[1_1_240px]">
            <Input
              type="email"
              placeholder="email@company.com"
              aria-label="Guest email"
              value={invEmail}
              onChange={(e) => { setInvEmail(e.target.value); setInvErr('') }}
              onKeyDown={(e) => { if (e.key === 'Enter') invite() }}
              aria-invalid={!!invErr || undefined}
            />
          </div>
          <div className="w-full sm:w-44">
            <Select
              aria-label="Guest role"
              options={ROLES.map((r) => ({ value: r, label: r }))}
              value={invRole}
              onChange={(v) => setInvRole(v as Role)}
            />
          </div>
          <Button variant="primary" onClick={invite}>Send invite</Button>
        </div>
        {invErr && <p role="alert" className="mt-2 text-[11.5px] text-bad [animation:shake_.4s]">{invErr}</p>}

        <div className="relative mt-4 overflow-x-auto rounded-[14px] border border-line">
          <table className="w-full border-collapse text-[13px]">
            <caption className="sr-only">Workspace users</caption>
            <thead>
              <tr>
                <th className="border-b border-line bg-g2 px-3 py-2.5 text-left text-xs font-medium text-fg-3">User</th>
                <th className="border-b border-line bg-g2 px-3 py-2.5 text-left text-xs font-medium text-fg-3" style={{ width: 190 }}>Role</th>
                <th className="border-b border-line bg-g2 px-3 py-2.5 text-left text-xs font-medium text-fg-3 max-md:hidden">Status</th>
                <th className="border-b border-line bg-g2 px-3 py-2.5 text-left text-xs font-medium text-fg-3 max-lg:hidden">Last access</th>
                <th className="border-b border-line bg-g2 px-3 py-2.5 text-xs" style={{ width: 52 }}><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u, i) => (
                <tr key={u.email} className="animate-fade-in">
                  <td className="border-b border-line px-3 py-2">
                    <span className="flex items-center gap-2.5">
                      <Avatar name={u.name} size="sm" />
                      <span className="min-w-0">
                        <b className="block font-medium">{u.name}{i === selfIndex && <span className="text-fg-3"> (you)</span>}</b>
                        <span className="block text-xs text-fg-3">{u.email}</span>
                      </span>
                    </span>
                  </td>
                  <td className="border-b border-line px-3 py-2">
                    <Select
                      size="sm"
                      aria-label={`Role for ${u.name}`}
                      options={ROLES.map((r) => ({ value: r, label: r }))}
                      value={u.role}
                      onChange={(v) => changeRole(i, v as Role)}
                    />
                  </td>
                  <td className="border-b border-line px-3 py-2 max-md:hidden">
                    <Badge tone={u.status === 'Active' ? 'success' : 'warning'}>{u.status}</Badge>
                  </td>
                  <td className="border-b border-line px-3 py-2 text-fg-2 max-lg:hidden">{u.last}</td>
                  <td className="border-b border-line px-2 py-2 text-right">
                    {i !== selfIndex && (
                      <IconButton size="sm" variant="ghost" label={`Remove ${u.name}`} icon={<Trash2 className="size-4" />} onClick={() => removeUser(i)} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>

      <GlassCard className="animate-rise">
        <h4 className="text-[13.5px] font-medium">What each role can do</h4>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[480px] border-collapse text-[13px]">
            <thead>
              <tr>
                <th className="py-2 text-left text-xs font-medium text-fg-3"></th>
                {ROLES.map((r) => (
                  <th key={r} className="py-2 text-left text-xs font-medium text-fg-3">{r}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERMISSIONS.map((row) => (
                <tr key={row.label}>
                  <td className="border-t border-line py-2 pr-3 text-fg-2">{row.label}</td>
                  {row.cells.map((v, k) => (
                    <td key={k} className={cn('border-t border-line py-2 text-[13px]', v === '—' ? 'text-fg-3' : 'text-fg')}>{v}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </>
  )
}

/* -------- Funnel -------- */

function FunnelSection() {
  const stages = useFunnel((s) => s.stages)
  const setStages = useFunnel((s) => s.setStages)
  const [newStage, setNewStage] = useState('')

  const countOf = (id: FunnelStage['id']) => DEALS.filter((d) => d.stage === id).length

  const swap = (i: number, j: number) => {
    if (j < 0 || j >= stages.length) return
    const next = stages.slice()
    const tmp = next[i]; next[i] = next[j]; next[j] = tmp
    setStages(next)
  }

  const recolor = (i: number) => {
    setStages(stages.map((s, j) => j === i ? { ...s, color: STAGE_PALETTE[(STAGE_PALETTE.indexOf(s.color) + 1) % STAGE_PALETTE.length] } : s))
  }

  const rename = (i: number, v: string) => setStages(stages.map((s, j) => j === i ? { ...s, title: v } : s))

  const setProb = (i: number, v: string) => {
    const p = Math.max(0, Math.min(100, parseInt(v.replace(/\D/g, ''), 10) || 0))
    setStages(stages.map((s, j) => j === i ? { ...s, prob: p } : s))
  }

  const removeStage = (i: number) => {
    const g = stages[i]
    const cnt = countOf(g.id)
    if (cnt) { toast(`Move the ${cnt} deal(s) in "${g.title}" before deleting`); return }
    if (stages.length <= 2) { toast('The pipeline needs at least 2 stages'); return }
    setStages(stages.filter((_, j) => j !== i))
    toast(`Stage "${g.title}" deleted`)
  }

  const addStage = () => {
    const nm = newStage.trim()
    if (!nm) { toast('Enter the stage name'); return }
    const next = stages.slice()
    const wonIdx = next.findIndex((x) => x.id === 'won' || x.title.toLowerCase() === 'ganho')
    const ns: FunnelStage = { id: `s${Date.now()}`, title: nm, color: STAGE_PALETTE[next.length % STAGE_PALETTE.length], prob: 60 }
    if (wonIdx >= 0) next.splice(wonIdx, 0, ns); else next.push(ns)
    setStages(next); setNewStage('')
    toast(`Stage "${nm}" created`)
  }

  return (
    <GlassCard className="animate-rise">
      <CardHeader title="Pipeline stages" description="Changes show up on the board right away. Click a color to change it." />
      <div className="flex flex-col divide-y divide-line">
        {stages.map((g, i) => {
          const cnt = countOf(g.id)
          const isFirst = i === 0
          const isLast = i === stages.length - 1
          return (
            <div key={g.id} className="animate-fade-in grid gap-2 py-2 grid-cols-[auto_auto_minmax(0,1fr)_auto] sm:grid-cols-[auto_auto_minmax(0,1fr)_120px_auto_auto] sm:items-center">
              <span className="flex items-center gap-0.5">
                <IconButton size="sm" variant="ghost" label={`Move ${g.title} up`} disabled={isFirst} icon={<ArrowUp className="size-4" />} onClick={() => swap(i, i - 1)} />
                <IconButton size="sm" variant="ghost" label={`Move ${g.title} down`} disabled={isLast} icon={<ArrowDown className="size-4" />} onClick={() => swap(i, i + 1)} />
              </span>
              <button
                type="button"
                className="size-6 rounded-full border-[3px] shadow-[0_0_0_1px_var(--line)] transition-transform hover:scale-110"
                style={{ background: g.color, borderColor: 'var(--bg)' }}
                aria-label={`Change the color of ${g.title}`}
                onClick={() => recolor(i)}
              />
              <Input
                value={g.title}
                onChange={(e) => rename(i, e.target.value)}
                aria-label={`Stage name ${g.title}`}
                className="h-10 text-[13px] md:h-9"
              />
              <div className="flex items-center gap-1 max-sm:col-span-4">
                <Input
                  inputMode="numeric"
                  value={String(g.prob)}
                  onChange={(e) => setProb(i, e.target.value)}
                  aria-label={`Probability for ${g.title}`}
                  className="h-10 w-20 text-right text-[13px] md:h-9"
                />
                <span className="text-xs text-fg-3">%</span>
              </div>
              <span className="max-sm:hidden"><Badge tone="neutral">{cnt} deal(s)</Badge></span>
              <IconButton size="sm" variant="ghost" label={`Delete ${g.title}`} title={cnt ? 'Move the deals before deleting' : 'Delete stage'} icon={<Trash2 className="size-4" />} onClick={() => removeStage(i)} />
            </div>
          )
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-stretch gap-2 sm:flex-nowrap">
        <Input
          value={newStage}
          onChange={(e) => setNewStage(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') addStage() }}
          placeholder="New stage, e.g. Contract sent"
          aria-label="New stage name"
          className="flex-1"
        />
        <Button variant="primary" icon={<Plus className="size-4" />} onClick={addStage}>Add</Button>
      </div>
    </GlassCard>
  )
}

/* -------- Integrations -------- */

function IntegrationsSection() {
  const navigate = useNavigate()
  const [ints, setInts] = useState<Record<IntegrationKey, boolean>>(DEFAULT_INTEGRATIONS)
  const [busy, setBusy] = useState<IntegrationKey | null>(null)

  const connected = Object.values(ints).filter(Boolean).length

  const toggle = (k: IntegrationKey, name: string) => {
    if (busy) return
    setBusy(k)
    setTimeout(() => {
      const was = ints[k]
      setInts((m) => ({ ...m, [k]: !m[k] }))
      setBusy(null)
      toast(`${name} ${was ? 'disconnected' : 'connected'}`)
    }, 900)
  }

  return (
    <GlassCard className="animate-rise">
      <CardHeader
        title="Integrations"
        description={`${connected} of ${INTEGRATIONS.length} connected`}
        action={<Button size="sm" variant="primary" icon={<Sparkles className="size-4" />} onClick={() => navigate('/agents/new')}>New AI agent</Button>}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {INTEGRATIONS.map((x, i) => {
          const on = ints[x.key]
          const isBusy = busy === x.key
          return (
            <article
              key={x.key}
              className={cn(
                'flex flex-col gap-2.5 rounded-[16px] border bg-g2 p-3.5 transition-[border-color,transform] animate-rise',
                on ? 'border-accent/60' : 'border-line',
              )}
              style={{ animationDelay: `${i * 40}ms`, animationFillMode: 'backwards' }}
            >
              <div className="flex items-center gap-2.5">
                <span className="grid size-10 shrink-0 place-items-center rounded-[11px] text-sm font-semibold text-white" style={{ background: x.color }}>{x.letter}</span>
                <div className="min-w-0 flex-1">
                  <b className="block text-[13.5px] font-medium">{x.name}</b>
                  <Badge tone={on ? 'success' : 'neutral'}>{on ? 'Connected' : 'Disconnected'}</Badge>
                </div>
              </div>
              <p className="min-h-[32px] text-xs text-fg-3">{x.desc}</p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant={on ? 'secondary' : 'primary'}
                  loading={isBusy}
                  onClick={() => toggle(x.key, x.name)}
                  className="flex-1"
                >
                  {isBusy ? (on ? 'Disconnecting…' : 'Connecting…') : (on ? 'Disconnect' : 'Connect')}
                </Button>
                {on && <Button size="sm" onClick={() => toast(`${x.name} settings come in the next phase`)}>Configure</Button>}
              </div>
            </article>
          )
        })}
      </div>
    </GlassCard>
  )
}

/* -------- Billing -------- */

function BillingSection({ planLabel }: { planLabel: PlanKey }) {
  const nav = useNavigate()
  const [plan, setPlan] = useState<PlanKey>(planLabel)
  const active = INITIAL_USERS.filter((u) => u.status === 'Active').length
  const currentPlan = PLANS.find((p) => p.key === plan) ?? PLANS[1]
  const seatPct = Math.round((active / SEATS_TOTAL) * 100)

  const money = (n: number) =>
    n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

  const nextInvoice = money(currentPlan.price * active)

  const invoices = ['November 2026', 'October 2026', 'September 2026', 'August 2026'].map((m, i) => ({
    month: m,
    seats: `${active - (i > 1 ? 1 : 0)} seats`,
    value: (currentPlan.price * (active - (i > 1 ? 1 : 0))).toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }),
  }))

  return (
    <>
      <GlassCard className="animate-rise">
        <CardHeader
          title={`Current plan: ${plan}`}
          description={`Next invoice on December 12 · ${nextInvoice}`}
          action={<Badge tone="success" live>Active</Badge>}
        />
        <div className="mb-1.5 flex items-center justify-between text-[12.5px]">
          <span className="text-fg-2">Seats in use</span>
          <b className="font-medium tabular-nums">{active} of {SEATS_TOTAL}</b>
        </div>
        <Progress value={seatPct} />
        <div className="mt-3 flex flex-wrap items-center gap-3 sm:flex-nowrap">
          <div className="min-w-0 flex-1">
            <b className="block text-[13px] font-medium">Payment method</b>
            <span className="text-[11.5px] text-fg-3">Card ending in 4242 · expires 08/28</span>
          </div>
          <Button size="sm" icon={<Pencil className="size-4" />} onClick={() => toast("Changing the card opens the payment provider's secure checkout")}>Change</Button>
        </div>
      </GlassCard>

      <div className="grid gap-3 lg:grid-cols-3">
        {PLANS.map((p) => {
          const cur = p.key === plan
          const isUpgrade = p.price > currentPlan.price
          return (
            <GlassCard
              key={p.key}
              lift
              className={cn('flex flex-col gap-2.5 animate-rise', cur && 'border-accent shadow-[0_0_0_3px_var(--soft)]')}
            >
              <div className="flex items-center justify-between">
                <b className="font-semibold">{p.key}</b>
                {cur && <Badge tone="success">Current plan</Badge>}
              </div>
              <div>
                <span className="text-[28px] font-medium tracking-tight">${p.price}</span>
                <span className="text-xs text-fg-3"> per seat/month</span>
              </div>
              <ul className="flex flex-col gap-1.5">
                {p.feats.map((f) => (
                  <li key={f} className="flex items-center gap-1.5 text-[12.5px] text-fg-2">
                    <Check className="size-3.5 text-ink" aria-hidden /> {f}
                  </li>
                ))}
              </ul>
              <Button
                variant={cur ? 'secondary' : isUpgrade ? 'primary' : 'secondary'}
                className="mt-auto"
                disabled={cur}
                onClick={() => {
                  if (cur) return
                  if (isUpgrade) { nav(`/checkout?plan=${p.key}`); return }
                  setPlan(p.key)
                  toast(`Plan changed to ${p.key}. The difference goes on your next invoice.`)
                }}
              >
                {cur ? 'Current plan' : isUpgrade ? 'Upgrade' : `Switch to ${p.key}`}
              </Button>
            </GlassCard>
          )
        })}
      </div>

      <GlassCard className="animate-rise">
        <CardHeader title="Invoices" description="Last 4 months" />
        <div className="overflow-x-auto rounded-[14px] border border-line">
          <table className="w-full min-w-[480px] border-collapse text-[13px]">
            <caption className="sr-only">Invoices</caption>
            <thead>
              <tr>
                <th className="border-b border-line bg-g2 px-3 py-2.5 text-left text-xs font-medium text-fg-3">Month</th>
                <th className="border-b border-line bg-g2 px-3 py-2.5 text-left text-xs font-medium text-fg-3">Seats</th>
                <th className="border-b border-line bg-g2 px-3 py-2.5 text-right text-xs font-medium text-fg-3">Value</th>
                <th className="border-b border-line bg-g2 px-3 py-2.5 text-left text-xs font-medium text-fg-3">Status</th>
                <th className="border-b border-line bg-g2 px-3 py-2.5"></th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.month} className="animate-fade-in">
                  <td className="border-b border-line px-3 py-2">{inv.month}</td>
                  <td className="border-b border-line px-3 py-2">{inv.seats}</td>
                  <td className="border-b border-line px-3 py-2 text-right tabular-nums">{inv.value}</td>
                  <td className="border-b border-line px-3 py-2"><Badge tone="success">Paid</Badge></td>
                  <td className="border-b border-line px-3 py-2">
                    <button type="button" className="rounded-md px-1.5 py-1 text-xs text-ink hover:bg-soft" onClick={() => toast(`Downloading the ${inv.month} invoice`)}>Download PDF</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </>
  )
}

/* -------- Log -------- */

function LogSection() {
  const [q, setQ] = useState('')
  const [type, setType] = useState('')

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase()
    return LOGS.filter((l) => (!type || l.type === type) && (!t || `${l.who} ${l.what} ${l.when}`.toLowerCase().includes(t)))
  }, [q, type])

  const typeColor = (name: string) => LOG_TYPES.find((t) => t.value === name)?.color ?? '#999'

  const typeOptions: SelectOption[] = [
    { value: '', label: 'All types' },
    ...LOG_TYPES.map((t) => ({ value: t.value, label: t.label, color: t.color })),
  ]

  return (
    <GlassCard className="animate-rise">
      <CardHeader title="Activity log" description="Who did what in the workspace over the last 7 days" />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="min-w-0 flex-[1_1_220px]">
          <Input
            type="search"
            placeholder="Search the log…"
            aria-label="Search the log"
            icon={<Search className="size-4" />}
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="w-full sm:w-44">
          <Select
            size="sm"
            aria-label="Filter by type"
            options={typeOptions}
            value={type}
            onChange={setType}
            renderValue={(s) => (s[0]?.value ? s[0].label : null)}
          />
        </div>
      </div>
      {filtered.length ? (
        <div className="flex flex-col divide-y divide-line">
          {filtered.map((l, i) => {
            const c = typeColor(l.type)
            return (
              <div key={`${l.who}-${i}`} className="animate-fade-in flex items-start gap-3 py-3" style={{ animationDelay: `${i * 30}ms` }}>
                <span className="grid size-9 shrink-0 place-items-center rounded-[11px]" style={{ background: `${c}26` }}>
                  <span className="size-2 rounded-full" style={{ background: c }} aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <b className="font-medium">{l.who}</b> <span className="text-[13px] text-fg-2">{l.what}</span>
                  <span className="mt-0.5 block text-[11.5px] text-fg-3">{l.type} · {l.when} · {l.ip}</span>
                </span>
              </div>
            )
          })}
        </div>
      ) : (
        <p className="py-3 text-xs text-fg-3">No entries found.</p>
      )}
    </GlassCard>
  )
}

