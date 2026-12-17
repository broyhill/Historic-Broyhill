import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate, useParams } from 'react-router'
import { useForm, type FieldErrors } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Calendar, CalendarDays, Camera, KanbanSquare, Mail } from 'lucide-react'
import {
  Avatar,
  Badge,
  Button,
  Field,
  GlassCard,
  IconButton,
  Input,
  ProgressRing,
  SegmentedControl,
  Select,
  Slider,
  Spinner,
  Switch,
  Textarea,
  cn,
  toast,
} from '@/ui'
import { useTheme } from '@/app/theme'
import { CONTACTS, OWNERS, STATUSES, ago, money } from '../mocks/data'
import { COMPANIES, ORIGINS, TAGS, STATES, maskZip, maskPhone, parseMoney, type Tag } from './mocks'

type TabKey = 'general' | 'address' | 'commercial' | 'history'
const TABS: { value: TabKey; label: string }[] = [
  { value: 'general', label: 'General' },
  { value: 'address', label: 'Address' },
  { value: 'commercial', label: 'Sales' },
  { value: 'history', label: 'History' },
]

const schema = z.object({
  first: z.string().min(1, 'Enter a name.'),
  last: z.string(),
  email: z.email('Enter a valid email.'),
  phone: z.string(),
  role: z.string(),
  company: z.string(),
  birth: z.string(),
  tags: z.array(z.string()),
  notes: z.string(),
  zip: z.string(),
  street: z.string(),
  num: z.string(),
  comp: z.string(),
  district: z.string(),
  city: z.string(),
  state: z.string(),
  owner: z.string(),
  status: z.string(),
  origin: z.string(),
  value: z.string(),
  prob: z.number().min(0).max(100),
  vip: z.boolean(),
  news: z.boolean(),
})
type Form = z.infer<typeof schema>

const FIELD_TO_TAB: Record<keyof Form, TabKey> = {
  first: 'general',
  last: 'general',
  email: 'general',
  phone: 'general',
  role: 'general',
  company: 'general',
  birth: 'general',
  tags: 'general',
  notes: 'general',
  zip: 'address',
  street: 'address',
  num: 'address',
  comp: 'address',
  district: 'address',
  city: 'address',
  state: 'address',
  owner: 'commercial',
  status: 'commercial',
  origin: 'commercial',
  value: 'commercial',
  prob: 'commercial',
  vip: 'commercial',
  news: 'commercial',
}

/** Contact record: 4 tabs with react-hook-form + zod, sticky save bar, timeline and completeness. */
export default function RecordPage() {
  const { id } = useParams<{ id?: string }>()
  const nav = useNavigate()
  const dock = useTheme((t) => t.layout === 'dock')
  const existing = useMemo(() => (id ? CONTACTS.find((c) => c.id === id) : undefined), [id])

  const defaults = useMemo<Form>(() => {
    const [first = '', ...rest] = (existing?.name ?? '').split(' ')
    return {
      first,
      last: rest.join(' '),
      email: existing?.email ?? '',
      phone: '',
      role: '',
      company: existing?.company ?? '',
      birth: '',
      tags: [],
      notes: '',
      zip: '',
      street: '',
      num: '',
      comp: '',
      district: '',
      city: '',
      state: '',
      owner: existing?.owner ?? OWNERS[0].value,
      status: existing?.status ?? 'lead',
      origin: 'Inbound',
      value: existing ? String(existing.value) : '',
      prob: 30,
      vip: false,
      news: true,
    }
  }, [existing])

  const form = useForm<Form>({ resolver: zodResolver(schema), defaultValues: defaults, mode: 'onBlur' })
  const { register, handleSubmit, formState, watch, setValue, reset } = form
  const values = watch()
  const errors = formState.errors

  const [tab, setTab] = useState<TabKey>('general')
  const [saving, setSaving] = useState(false)
  const [zipLoading, setZipLoading] = useState(false)

  useEffect(() => {
    reset(defaults)
  }, [defaults, reset])

  // Error indicators on tabs
  const tabHasError = (k: TabKey) =>
    (Object.keys(errors) as (keyof Form)[]).some((f) => FIELD_TO_TAB[f] === k)

  const fullName = `${values.first} ${values.last}`.trim()
  const statusMeta = STATUSES.find((s) => s.value === values.status) ?? STATUSES[0]

  // Completeness
  const CHECK_FIELDS: (keyof Form)[] = ['first', 'last', 'email', 'phone', 'role', 'company', 'zip', 'city', 'state', 'owner']
  const filled = CHECK_FIELDS.filter((k) => String(values[k] ?? '').trim()).length
  const pct = Math.round((filled / CHECK_FIELDS.length) * 100)
  const missingLabels: Partial<Record<keyof Form, string>> = {
    last: 'last name',
    phone: 'phone',
    role: 'job title',
    company: 'company',
    zip: 'ZIP code',
    city: 'city',
    state: 'state',
  }
  const missing = (Object.keys(missingLabels) as (keyof Form)[])
    .filter((k) => !String(values[k] ?? '').trim())
    .map((k) => missingLabels[k]!)
  const missingText = missing.length
    ? 'Missing: ' + missing.slice(0, 3).join(', ') + (missing.length > 3 ? '…' : '')
    : 'All main fields are filled in'

  const findZip = async () => {
    if (values.zip.replace(/\D/g, '').length !== 5) {
      toast('Enter a 5-digit ZIP code')
      return
    }
    setZipLoading(true)
    await new Promise((r) => setTimeout(r, 800))
    setValue('street', 'Market Street', { shouldDirty: true })
    setValue('district', 'SoMa', { shouldDirty: true })
    setValue('city', 'San Francisco', { shouldDirty: true })
    setValue('state', 'CA', { shouldDirty: true })
    setZipLoading(false)
  }

  const onValid = async (data: Form) => {
    setSaving(true)
    await new Promise((r) => setTimeout(r, 700))
    setSaving(false)
    toast(`${data.first} ${data.last}`.trim() + ' saved')
    reset(data) // marks form as pristine
  }

  const onInvalid = (errs: FieldErrors<Form>) => {
    const first = (Object.keys(errs) as (keyof Form)[])[0]
    if (first) setTab(FIELD_TO_TAB[first])
    toast('Fix the highlighted fields')
  }

  const toggleTag = (t: Tag) => {
    const has = values.tags.includes(t)
    setValue('tags', has ? values.tags.filter((x) => x !== t) : [...values.tags, t], { shouldDirty: true })
  }

  const title = fullName || 'New contact'
  const sub = existing
    ? (values.role || 'Contact') + (values.company ? ' · ' + values.company : '')
    : 'Fill in the details and save to create the record.'

  return (
    <>
      <header className="stagger flex flex-wrap items-end justify-between gap-4">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <div className="relative shrink-0">
            <Avatar name={fullName || 'N C'} size="xl" />
            <IconButton
              size="sm"
              round
              label="Change photo"
              icon={<Camera className="size-4" />}
              onClick={() => toast('Photo upload comes in the next phase')}
              className="absolute -right-1 -bottom-1"
            />
          </div>
          <div className="min-w-0">
            <button
              type="button"
              className="mb-1 rounded-lg px-1 py-0.5 text-[12.5px] text-fg-2 hover:bg-soft hover:text-ink"
              onClick={() => nav('/contacts')}
            >
              ← Contacts
            </button>
            <h1 className="text-2xl font-medium tracking-tight sm:text-[32px]">{title}</h1>
            <p className="text-[13.5px] text-fg-2">{sub}</p>
          </div>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <Button className="flex-1 sm:flex-none" onClick={() => nav('/contacts')}>Cancel</Button>
          <Button
            className="flex-1 sm:flex-none"
            variant="primary"
            loading={saving}
            onClick={handleSubmit(onValid, onInvalid)}
          >
            {saving ? 'Saving…' : existing ? 'Save' : 'Create contact'}
          </Button>
        </div>
      </header>

      <SegmentedControl
        aria-label="Record sections"
        variant="tabs"
        value={tab}
        onChange={setTab}
        options={TABS.map((t) => ({ value: t.value, label: tabHasError(t.value) ? `${t.label} •` : t.label }))}
      />

      <form
        onSubmit={handleSubmit(onValid, onInvalid)}
        noValidate
        className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]"
      >
        <div className="flex min-w-0 flex-col gap-4">
          {tab === 'general' && (
            <GlassCard className="animate-rise">
              <h3 className="mb-3 text-[14.5px] font-medium">General</h3>
              <div className="grid gap-x-4 sm:grid-cols-2">
                <Field label="Name" required error={errors.first?.message}>
                  <Input placeholder="Name" {...register('first')} />
                </Field>
                <Field label="Last name">
                  <Input placeholder="Last name" {...register('last')} />
                </Field>
                <Field label="Email" required error={errors.email?.message}>
                  <Input type="email" placeholder="name@company.com" icon={<Mail className="size-4" />} {...register('email')} />
                </Field>
                <Field label="Phone">
                  <Input
                    type="tel"
                    inputMode="numeric"
                    placeholder="(555) 010-0000"
                    value={values.phone}
                    onChange={(e) => setValue('phone', maskPhone(e.target.value), { shouldDirty: true })}
                  />
                </Field>
                <Field label="Job title">
                  <Input placeholder="E.g. Sales Director" {...register('role')} />
                </Field>
                <Field label="Company">
                  <Select
                    searchable
                    searchPlaceholder="Search company…"
                    aria-label="Company"
                    placeholder="Select a company"
                    value={values.company}
                    onChange={(v) => setValue('company', v, { shouldDirty: true })}
                    options={COMPANIES.map((c) => ({ value: c, label: c }))}
                  />
                </Field>
                <Field label="Date of birth">
                  <Input type="date" {...register('birth')} />
                </Field>
                <Field label="Tags" className="sm:col-span-2">
                  <div className="flex flex-wrap gap-2">
                    {TAGS.map((t) => {
                      const on = values.tags.includes(t)
                      return (
                        <button
                          key={t}
                          type="button"
                          aria-pressed={on}
                          onClick={() => toggleTag(t)}
                          className={cn(
                            'min-h-10 rounded-full border px-3 text-xs transition-colors md:min-h-8',
                            on ? 'border-accent bg-accent text-accent-fg' : 'border-line bg-g2 text-fg-2 hover:bg-g3',
                          )}
                        >
                          {t}
                        </button>
                      )
                    })}
                  </div>
                </Field>
                <Field label="Notes" className="sm:col-span-2">
                  <Textarea placeholder="Context, preferences, next steps…" {...register('notes')} />
                </Field>
              </div>
            </GlassCard>
          )}

          {tab === 'address' && (
            <GlassCard className="animate-rise">
              <h3 className="mb-3 text-[14.5px] font-medium">Address</h3>
              <div className="grid gap-x-4 sm:grid-cols-2">
                <Field label="ZIP code" className="sm:col-span-2">
                  <div className="flex flex-wrap gap-2 sm:flex-nowrap">
                    <Input
                      inputMode="numeric"
                      placeholder="00000"
                      value={values.zip}
                      onChange={(e) => setValue('zip', maskZip(e.target.value), { shouldDirty: true })}
                    />
                    <Button onClick={findZip} className="shrink-0" loading={zipLoading}>
                      Search
                    </Button>
                  </div>
                </Field>
                <Field label="Street" className="sm:col-span-2">
                  <Input placeholder="Street" {...register('street')} />
                </Field>
                <Field label="Number">
                  <Input placeholder="Nº" {...register('num')} />
                </Field>
                <Field label="Address line 2">
                  <Input placeholder="Suite, floor…" {...register('comp')} />
                </Field>
                <Field label="District">
                  <Input placeholder="District" {...register('district')} />
                </Field>
                <Field label="City">
                  <Input placeholder="City" {...register('city')} />
                </Field>
                <Field label="State" className="sm:col-span-2">
                  <Select
                    searchable
                    searchPlaceholder="Search state…"
                    aria-label="State"
                    placeholder="Select a state"
                    value={values.state}
                    onChange={(v) => setValue('state', v, { shouldDirty: true })}
                    options={STATES.map((u) => ({ value: u.value, label: u.label, description: u.value }))}
                  />
                </Field>
              </div>
            </GlassCard>
          )}

          {tab === 'commercial' && (
            <GlassCard className="animate-rise">
              <h3 className="mb-3 text-[14.5px] font-medium">Sales</h3>
              <div className="grid gap-x-4 sm:grid-cols-2">
                <Field label="Owner">
                  <Select
                    searchable
                    searchPlaceholder="Search person…"
                    aria-label="Owner"
                    placeholder="Select"
                    value={values.owner}
                    onChange={(v) => setValue('owner', v, { shouldDirty: true })}
                    options={OWNERS.map((o) => ({ value: o.value, label: o.label, description: o.description, avatar: o.avatar }))}
                  />
                </Field>
                <Field label="Status">
                  <Select
                    aria-label="Status"
                    value={values.status}
                    onChange={(v) => setValue('status', v, { shouldDirty: true })}
                    options={STATUSES.map((s) => ({ value: s.value, label: s.label, color: s.color }))}
                  />
                </Field>
                <Field label="Source">
                  <Select
                    aria-label="Source"
                    value={values.origin}
                    onChange={(v) => setValue('origin', v, { shouldDirty: true })}
                    options={ORIGINS.map((o) => ({ value: o, label: o }))}
                  />
                </Field>
                <Field label="Potential value ($)">
                  <Input inputMode="decimal" placeholder="0.00" {...register('value')} />
                </Field>
                <Field label={`Closing probability · ${values.prob}%`} className="sm:col-span-2">
                  <Slider
                    label="Closing probability"
                    value={values.prob}
                    onChange={(v) => setValue('prob', v, { shouldDirty: true })}
                    step={5}
                  />
                </Field>
                <div className="sm:col-span-2 flex flex-col gap-3 pt-2">
                  <SwitchRow
                    title="VIP customer"
                    description="Priority support and a dedicated manager"
                    checked={values.vip}
                    onChange={(v) => setValue('vip', v, { shouldDirty: true })}
                  />
                  <SwitchRow
                    title="Gets the newsletter"
                    description="Includes the contact in monthly campaigns"
                    checked={values.news}
                    onChange={(v) => setValue('news', v, { shouldDirty: true })}
                  />
                </div>
              </div>
            </GlassCard>
          )}

          {tab === 'history' && (
            <GlassCard className="animate-rise">
              <h3 className="mb-3 text-[14.5px] font-medium">History</h3>
              <ol className="relative flex flex-col gap-3 pl-5 before:absolute before:top-1 before:bottom-1 before:left-1 before:w-px before:bg-line">
                {[
                  { title: 'Proposal sent', meta: 'Helena Duarte · today, 09:42' },
                  { title: 'Discovery meeting', meta: 'Caio Menezes · yesterday, 15:00 · 45 min' },
                  { title: 'Email opened 3 times', meta: 'Tracking · Nov 14' },
                  { title: 'Contact created from the website form', meta: 'Automation · Nov 12', mute: true },
                ].map((item, i) => (
                  <li
                    key={item.title}
                    className={cn('relative animate-rise', item.mute && 'opacity-70')}
                    style={{ animationDelay: `${i * 60}ms` }}
                  >
                    <span aria-hidden className="absolute top-1.5 -left-[22px] size-2.5 rounded-full border-2 border-accent bg-bg" />
                    <b className="block text-[13.5px] font-medium">{item.title}</b>
                    <p className="text-xs text-fg-3">{item.meta}</p>
                  </li>
                ))}
              </ol>
            </GlassCard>
          )}
        </div>

        <aside className="flex flex-col gap-4">
          <GlassCard>
            <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-[14.5px] font-medium">Summary</h3>
                <p className="text-xs text-fg-3">Record quality</p>
              </div>
              <Badge tone={statusMeta.tone} dot={statusMeta.color}>
                {statusMeta.label}
              </Badge>
            </div>
            <div className="flex items-center gap-4">
              <ProgressRing value={pct} />
              <div className="min-w-0">
                <b className="block text-[13.5px] font-medium">Record {pct}% complete</b>
                <span className="text-xs text-fg-3">{missingText}</span>
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-2 text-[13px]">
              <InfoRow label="Owner" value={values.owner} />
              <InfoRow label="Potential value" value={values.value ? money(parseMoney(values.value)) : '—'} />
              <InfoRow label="Created on" value={existing ? 'Nov 12, 2026' : 'Not saved yet'} />
              <InfoRow label="Last activity" value={existing ? ago(existing.days) : '—'} />
            </div>
          </GlassCard>

          <GlassCard>
            <div className="mb-3">
              <h3 className="text-[14.5px] font-medium">Next steps</h3>
              <p className="text-xs text-fg-3">Quick actions for this contact</p>
            </div>
            <div className="flex flex-col gap-2">
              <Button
                className="justify-start"
                icon={<CalendarDays className="size-4" />}
                onClick={() => toast('Schedule activity')}
              >
                Schedule activity
              </Button>
              <Button
                className="justify-start"
                icon={<KanbanSquare className="size-4" />}
                onClick={() => toast('Create deal')}
              >
                Create deal
              </Button>
              <Button
                className="justify-start"
                icon={<Mail className="size-4" />}
                onClick={() => toast(`Email draft to ${values.email || 'the contact'}`)}
              >
                Send email
              </Button>
              <Button
                className="justify-start"
                icon={<Calendar className="size-4" />}
                onClick={() => toast('New task added')}
              >
                New task
              </Button>
            </div>
          </GlassCard>
        </aside>
      </form>

      {formState.isDirty && createPortal(
        <div
          role="region"
          aria-label="Unsaved changes"
          className={cn('pop fixed inset-x-3 z-40', dock ? 'bottom-[calc(92px+env(safe-area-inset-bottom))]' : 'bottom-[calc(16px+env(safe-area-inset-bottom))]', 'flex items-center gap-2.5 rounded-[18px] px-4 py-2.5 animate-sheet-up sm:inset-x-auto sm:right-6 sm:left-1/2 sm:max-w-[520px] sm:-translate-x-1/2')}
        >
          <span aria-hidden className="size-2 shrink-0 rounded-full bg-warn [animation:pulse-dot_2s_infinite]" />
          <span className="flex-1 text-[13px]">Unsaved changes</span>
          <Button size="sm" onClick={() => reset(defaults)}>
            Discard
          </Button>
          <Button size="sm" variant="primary" loading={saving} onClick={handleSubmit(onValid, onInvalid)}>
            {saving ? <Spinner /> : 'Save changes'}
          </Button>
        </div>,
        document.body,
      )}
    </>
  )
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-line py-1.5 last:border-b-0">
      <span className="text-fg-3">{label}</span>
      <b className="min-w-0 truncate text-right font-medium">{value}</b>
    </div>
  )
}

function SwitchRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string
  description: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[13px] border border-line bg-g2 px-3 py-2.5">
      <div className="min-w-0">
        <b className="block text-[13.5px] font-medium">{title}</b>
        <span className="text-xs text-fg-3">{description}</span>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} label={title} />
    </div>
  )
}
