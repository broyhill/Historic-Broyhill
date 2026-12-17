import { useMemo, useState } from 'react'
import { Camera, Laptop } from 'lucide-react'
import {
  Avatar, Badge, Button, CardHeader, GlassCard, Input, SegmentedControl, Select, Switch, Textarea, cn, toast,
} from '@/ui'
import { useSession } from '@/app/session'
import { TENANTS, currentTenant, useTheme, type Layout, type Mode, type TenantId } from '@/app/theme'

type TabId = 'profile' | 'security' | 'notifications' | 'preferences'

const TABS: { value: TabId; label: string }[] = [
  { value: 'profile', label: 'Profile' },
  { value: 'security', label: 'Security' },
  { value: 'notifications', label: 'Notifications' },
  { value: 'preferences', label: 'Preferences' },
]

const NOTIF_ROWS: { label: string; sub: string }[] = [
  { label: 'New deals', sub: 'When a deal is assigned to you' },
  { label: 'Mentions', sub: 'When someone mentions you in a note' },
  { label: 'Activities', sub: 'Reminders for calls and meetings' },
  { label: 'Weekly report', sub: 'Team summary every Monday' },
]

const CHANNELS = ['Email', 'Push', 'SMS'] as const

const LANGUAGES = [
  { value: 'pt-BR', label: 'Português (Brasil)', description: 'pt-BR' },
  { value: 'pt-PT', label: 'Português (Portugal)', description: 'pt-PT' },
  { value: 'en-US', label: 'English (US)', description: 'en-US' },
  { value: 'es-ES', label: 'Español', description: 'es-ES' },
]

const TIMEZONES = [
  { value: 'America/Sao_Paulo', label: 'San Francisco', description: 'GMT−3 · America/Sao_Paulo' },
  { value: 'America/Manaus', label: 'Manaus', description: 'GMT−4 · America/Manaus' },
  { value: 'America/Recife', label: 'Denver', description: 'GMT−3 · America/Recife' },
  { value: 'America/Noronha', label: 'Fernando de Noronha', description: 'GMT−2 · America/Noronha' },
  { value: 'America/New_York', label: 'New York', description: 'GMT−5 · America/New_York' },
  { value: 'America/Los_Angeles', label: 'Los Angeles', description: 'GMT−8 · America/Los_Angeles' },
  { value: 'Europe/Lisbon', label: 'Lisbon', description: 'GMT+0 · Europe/Lisbon' },
  { value: 'Europe/London', label: 'London', description: 'GMT+0 · Europe/London' },
  { value: 'Europe/Madrid', label: 'Madrid', description: 'GMT+1 · Europe/Madrid' },
  { value: 'Asia/Tokyo', label: 'Tokyo', description: 'GMT+9 · Asia/Tokyo' },
  { value: 'Australia/Sydney', label: 'Sydney', description: 'GMT+11 · Australia/Sydney' },
]

const DATE_FORMATS = [
  { value: 'dd/mm/yyyy', label: 'dd/mm/yyyy' },
  { value: 'mm/dd/yyyy', label: 'mm/dd/yyyy' },
  { value: 'yyyy-mm-dd', label: 'yyyy-mm-dd' },
]

const CURRENCIES = [
  { value: 'BRL', label: 'Brazilian real (R$)', description: 'BRL' },
  { value: 'USD', label: 'US dollar ($)', description: 'USD' },
  { value: 'EUR', label: 'Euro (€)', description: 'EUR' },
  { value: 'GBP', label: 'Pound (£)', description: 'GBP' },
]

function maskPhone(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 10)
  if (d.length <= 3) return d ? `(${d}` : ''
  if (d.length <= 6) return `(${d.slice(0, 3)}) ${d.slice(3)}`
  return `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}`
}

export default function ProfilePage() {
  const user = useSession((s) => s.user)
  const { tenant } = useTheme()
  const tn = currentTenant(tenant)
  const [tab, setTab] = useState<TabId>('profile')

  const defaultName = user?.name ?? 'Helena Duarte'
  const defaultEmail = user?.email ?? `${defaultName.split(' ')[0].toLowerCase()}@${tn.name.toLowerCase()}.com`
  const defaultRole = user?.role ?? 'Head of Sales'

  return (
    <>
      <div className="stagger">
        <Cover />
        <div className="relative -mt-14 flex flex-col items-start gap-3 px-3 sm:flex-row sm:items-end sm:gap-4 sm:px-7">
          <div className="relative">
            <Avatar name={defaultName} size="xl" className="ring-4 ring-bg" />
            <span className="absolute right-1 bottom-1 size-3 rounded-full border-2 border-bg bg-[#4CC38A]" aria-hidden />
          </div>
          <div className="w-full min-w-0 sm:w-auto sm:flex-1 sm:pb-1.5">
            <h1 className="m-0 text-2xl font-medium tracking-tight sm:text-[28px]">{defaultName}</h1>
            <p className="text-[13px] text-fg-2">{defaultRole} · {tn.name} · {defaultEmail}</p>
          </div>
          <div className="sm:pb-2">
            <Button icon={<Camera className="size-4" />} onClick={() => toast('Photo upload comes in the next phase')}>Change photo</Button>
          </div>
        </div>
      </div>

      <SegmentedControl<TabId>
        aria-label="Profile sections"
        variant="tabs"
        value={tab}
        onChange={setTab}
        options={TABS}
      />

      {tab === 'profile' && <ProfileTab defaultName={defaultName} defaultEmail={defaultEmail} defaultRole={defaultRole} tenantName={tn.name} tenantPlan={tn.plan} />}
      {tab === 'security' && <SecurityTab />}
      {tab === 'notifications' && <NotificationsTab />}
      {tab === 'preferences' && <PreferencesTab />}
    </>
  )
}

function Cover() {
  return (
    <div
      className="relative h-[170px] overflow-hidden rounded-[22px]"
      aria-hidden
      style={{ background: 'linear-gradient(120deg, var(--ac2), var(--ac) 55%, color-mix(in srgb, var(--ac) 35%, var(--bg)))' }}
    >
      <span
        className="absolute size-[440px] rounded-full [animation:float_14s_ease-in-out_infinite_alternate]"
        style={{ right: -80, top: -230, background: 'radial-gradient(circle, rgba(255,255,255,.4), transparent 65%)' }}
      />
      <span
        className="absolute inset-0"
        style={{ background: 'repeating-radial-gradient(circle at 15% 130%, transparent 0 26px, rgba(255,255,255,.07) 26px 27px)' }}
      />
    </div>
  )
}

/* -------- Profile -------- */

function ProfileTab({
  defaultName, defaultEmail, defaultRole, tenantName, tenantPlan,
}: { defaultName: string; defaultEmail: string; defaultRole: string; tenantName: string; tenantPlan: string }) {
  const [name, setName] = useState(defaultName)
  const [email, setEmail] = useState(defaultEmail)
  const [phone, setPhone] = useState('(555) 010-4321')
  const [role, setRole] = useState(defaultRole)
  const [bio, setBio] = useState('I lead the sales team and look after our strategic accounts.')
  const [saving, setSaving] = useState(false)

  const save = () => {
    setSaving(true)
    setTimeout(() => { setSaving(false); toast('Profile updated') }, 700)
  }

  return (
    <div className="grid gap-3.5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <GlassCard className="animate-rise">
        <h3 className="mb-3.5 text-[14.5px] font-medium">Personal details</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-fg-2">Full name</span>
            <Input value={name} onChange={(e) => setName(e.target.value)} aria-label="Full name" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-fg-2">Email</span>
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="Email" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-fg-2">Phone</span>
            <Input type="tel" value={phone} onChange={(e) => setPhone(maskPhone(e.target.value))} aria-label="Phone" />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-fg-2">Job title</span>
            <Input value={role} onChange={(e) => setRole(e.target.value)} aria-label="Job title" />
          </label>
          <label className="flex flex-col gap-1.5 sm:col-span-2">
            <span className="flex items-center justify-between text-xs text-fg-2">
              Bio <span className="text-fg-3">{bio.length}/160</span>
            </span>
            <Textarea
              value={bio}
              onChange={(e) => setBio(e.target.value.slice(0, 160))}
              aria-label="Bio"
            />
          </label>
        </div>
        <div className="mt-3 flex justify-end">
          <Button variant="primary" loading={saving} onClick={save}>Save profile</Button>
        </div>
      </GlassCard>

      <GlassCard className="animate-rise">
        <h3 className="mb-2.5 text-[14.5px] font-medium">Account</h3>
        {[
          ['Workspace', tenantName],
          ['Plan', tenantPlan],
          ['Permission', 'Admin'],
          ['Member since', 'March 2024'],
          ['Last access', 'Now'],
        ].map(([k, v], i) => (
          <div key={k} className={cn('flex items-center justify-between py-2 text-[13px]', i < 4 && 'border-b border-line')}>
            <span className="text-fg-3">{k}</span>
            {k === 'Permission' ? <Badge tone="success">{v}</Badge> : <b className="font-medium">{v}</b>}
          </div>
        ))}
      </GlassCard>
    </div>
  )
}

/* -------- Security -------- */

function SecurityTab() {
  const [cur, setCur] = useState('')
  const [n, setN] = useState('')
  const [c, setC] = useState('')
  const [err, setErr] = useState('')
  const [two, setTwo] = useState(true)
  const [sessions, setSessions] = useState([
    { id: 1, dev: 'MacBook Pro · Chrome', loc: 'San Francisco, US', when: 'Now', current: true },
    { id: 2, dev: 'iPhone 15 · App', loc: 'San Francisco, US', when: '2 hours ago', current: false },
    { id: 3, dev: 'Windows · Edge', loc: 'Austin, US', when: '3 days ago', current: false },
  ])

  const score = useMemo(
    () => (n.length >= 8 ? 1 : 0) + (/[A-Z]/.test(n) ? 1 : 0) + (/\d/.test(n) ? 1 : 0) + (/[^A-Za-z0-9]/.test(n) ? 1 : 0),
    [n],
  )
  const rules = [
    { label: 'At least 8 characters', ok: n.length >= 8 },
    { label: 'One uppercase letter', ok: /[A-Z]/.test(n) },
    { label: 'One number', ok: /\d/.test(n) },
    { label: 'One symbol', ok: /[^A-Za-z0-9]/.test(n) },
  ]
  const strengthLabel = !n ? '—' : ['Weak', 'Weak', 'Fair', 'Good', 'Strong'][score]
  const strengthTones = ['bg-g3', 'bg-bad', 'bg-warn', 'bg-accent-2', 'bg-accent'] as const
  const mismatch = !!c && c !== n

  const changePw = () => {
    let e = ''
    if (!cur) e = 'Enter your current password.'
    else if (score < 3) e = 'The new password is weak. Meet at least 3 requirements.'
    else if (n !== c) e = "The passwords don't match."
    if (e) { setErr(e); return }
    setErr(''); setCur(''); setN(''); setC('')
    toast('Password updated')
  }

  const revoke = (id: number, dev: string) => {
    setSessions((list) => list.filter((s) => s.id !== id))
    toast(`Session ended: ${dev}`)
  }
  const hasOthers = sessions.some((s) => !s.current)
  const revokeOthers = () => {
    setSessions((list) => list.filter((s) => s.current))
    toast('Other sessions signed out')
  }

  return (
    <div className="grid gap-3.5 lg:grid-cols-2">
      <GlassCard className="animate-rise">
        <h3 className="mb-3.5 text-[14.5px] font-medium">Change password</h3>
        <label className="mb-3 flex flex-col gap-1.5">
          <span className="text-xs text-fg-2">Current password</span>
          <Input type="password" value={cur} onChange={(e) => { setCur(e.target.value); setErr('') }} aria-label="Current password" />
        </label>
        <label className="mb-2 flex flex-col gap-1.5">
          <span className="text-xs text-fg-2">New password</span>
          <Input type="password" value={n} onChange={(e) => { setN(e.target.value); setErr('') }} aria-label="New password" />
        </label>
        <div className="mb-2 grid grid-cols-4 gap-1">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={cn('h-[5px] rounded-[3px] transition-colors duration-300', i < score ? strengthTones[score] : 'bg-g3')} aria-hidden />
          ))}
        </div>
        <p className="mb-1.5 text-xs text-fg-3">Strength: <b className="font-medium text-fg">{strengthLabel}</b></p>
        <ul className="mb-3 flex flex-col gap-0.5">
          {rules.map((r) => (
            <li key={r.label} className={cn('flex items-center gap-1.5 text-xs transition-colors', r.ok ? 'text-ink' : 'text-fg-3')}>
              <svg viewBox="0 0 24 24" className="size-3.5" aria-hidden fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
              {r.label}
            </li>
          ))}
        </ul>
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-fg-2">Confirm new password</span>
          <Input type="password" value={c} onChange={(e) => { setC(e.target.value); setErr('') }} aria-label="Confirm new password" aria-invalid={mismatch || undefined} />
        </label>
        {err && <p role="alert" className="mt-2 text-[11.5px] text-bad [animation:shake_.4s]">{err}</p>}
        <div className="mt-3 flex justify-end">
          <Button variant="primary" onClick={changePw}>Update password</Button>
        </div>
      </GlassCard>

      <div className="flex flex-col gap-3.5">
        <GlassCard className="animate-rise">
          <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">
            <div className="min-w-0 flex-1">
              <b className="block text-[13px] font-medium">Two-step verification</b>
              <span className="text-[11.5px] text-fg-3">Code by authenticator app or SMS at every sign-in</span>
            </div>
            <Switch checked={two} onCheckedChange={(v) => { setTwo(v); toast(v ? 'Two-step verification turned on' : 'Two-step verification turned off') }} label="Two-step verification" />
          </div>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <Badge tone="success">Authenticator app</Badge>
            <Badge tone="neutral">SMS · ending in 4821</Badge>
          </div>
        </GlassCard>

        <GlassCard className="animate-rise">
          <CardHeader
            title="Active sessions"
            description="Devices signed in to your account"
            action={hasOthers && (
              <button type="button" className="rounded-md px-1.5 py-1 text-xs font-medium text-ink hover:bg-soft" onClick={revokeOthers}>Sign out others</button>
            )}
          />
          <div className="flex flex-col divide-y divide-line">
            {sessions.map((s) => (
              <div key={s.id} className="flex items-center gap-3 py-3 animate-rise">
                <span className="grid size-10 shrink-0 place-items-center rounded-[11px] bg-g3 text-fg-2">
                  <Laptop className="size-4" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block text-[13px] font-medium">{s.dev}</b>
                  <span className="text-[11.5px] text-fg-3">{s.loc} · {s.when}</span>
                </span>
                {s.current ? (
                  <Badge tone="success">This device</Badge>
                ) : (
                  <Button size="sm" onClick={() => revoke(s.id, s.dev)}>Sign out</Button>
                )}
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </div>
  )
}

/* -------- Notifications -------- */

function NotificationsTab() {
  const [grid, setGrid] = useState<boolean[][]>([
    [true, true, false],
    [true, false, false],
    [true, true, true],
    [true, false, false],
  ])

  const set = (i: number, j: number, v: boolean) => {
    setGrid((g) => g.map((row, ri) => ri === i ? row.map((c, ci) => (ci === j ? v : c)) : row))
  }

  return (
    <GlassCard className="animate-rise">
      <CardHeader title="Notifications" description="Choose how you want to be notified" />
      <div className="overflow-x-auto">
        <div className="grid min-w-[420px] items-center gap-y-1 text-[13px]" style={{ gridTemplateColumns: 'minmax(0,1fr) repeat(3, 72px)' }}>
          <span />
          {CHANNELS.map((ch) => (
            <span key={ch} className="pb-1.5 text-center text-xs text-fg-3">{ch}</span>
          ))}
          {NOTIF_ROWS.map((r, i) => (
            <div key={r.label} className="contents">
              <div className="border-b border-line py-3">
                <b className="block text-[13px] font-medium">{r.label}</b>
                <span className="text-[11.5px] text-fg-3">{r.sub}</span>
              </div>
              {CHANNELS.map((ch, j) => (
                <div key={ch} className="grid place-items-center border-b border-line py-3">
                  <Switch
                    checked={grid[i][j]}
                    onCheckedChange={(v) => set(i, j, v)}
                    label={`${r.label} by ${ch}`}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </GlassCard>
  )
}

/* -------- Preferences -------- */

function PreferencesTab() {
  const { tenant, setTenant, mode, setMode, layout, setLayout } = useTheme()
  const [lang, setLang] = useState('en-US')
  const [tz, setTz] = useState('America/Sao_Paulo')
  const [df, setDf] = useState('dd/mm/yyyy')
  const [cur, setCur] = useState('USD')

  return (
    <div className="grid gap-3.5 lg:grid-cols-2">
      <GlassCard className="animate-rise">
        <h3 className="mb-3.5 text-[14.5px] font-medium">Appearance</h3>
        <p className="mb-2 text-xs text-fg-2">Workspace theme</p>
        <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {TENANTS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTenant(t.id as TenantId)}
              className={cn(
                'lift flex min-h-[56px] items-center gap-2.5 rounded-[14px] border p-2.5 text-left',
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
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-fg-2">Mode</span>
          <SegmentedControl<Mode>
            aria-label="Mode"
            value={mode}
            onChange={setMode}
            options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]}
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-fg-2">Navigation</span>
          <SegmentedControl<Layout>
            aria-label="Navigation"
            value={layout}
            onChange={setLayout}
            options={[{ value: 'sidebar', label: 'Sidebar' }, { value: 'dock', label: 'Floating dock' }]}
          />
        </div>
      </GlassCard>

      <GlassCard className="animate-rise">
        <h3 className="mb-3.5 text-[14.5px] font-medium">Region and language</h3>
        <label className="mb-3 flex flex-col gap-1.5">
          <span className="text-xs text-fg-2">Language</span>
          <Select aria-label="Language" options={LANGUAGES} value={lang} onChange={setLang} />
        </label>
        <label className="mb-3 flex flex-col gap-1.5">
          <span className="text-xs text-fg-2">Time zone</span>
          <Select
            aria-label="Time zone"
            searchable
            searchPlaceholder="Search city or time zone…"
            options={TIMEZONES}
            value={tz}
            onChange={setTz}
            renderValue={(s) => (s[0] ? `${s[0].label} (${s[0].description?.split(' · ')[0]})` : null)}
          />
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-fg-2">Date format</span>
            <Select aria-label="Date format" options={DATE_FORMATS} value={df} onChange={setDf} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-fg-2">Currency</span>
            <Select aria-label="Currency" options={CURRENCIES} value={cur} onChange={setCur} />
          </label>
        </div>
      </GlassCard>
    </div>
  )
}
