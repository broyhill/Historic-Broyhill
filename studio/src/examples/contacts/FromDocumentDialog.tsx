import { useEffect, useRef, useState } from 'react'
import { Bot, FileText, Info, TriangleAlert, Upload } from 'lucide-react'
import { Button, Dialog, Field, Input, Select, Spinner, cn, toast } from '@/ui'
import { OWNERS } from '../mocks/data'

/**
 * New contact from a document: the AI reads the PDF, fills in the fields and shows where each
 * value came from. Whatever is not in the document is flagged for the person to complete.
 */
type Key = 'name' | 'email' | 'phone' | 'company' | 'role' | 'city' | 'value' | 'origin'
type Step = 'pick' | 'reading' | 'review'

const READ: Record<Key, { value: string; hint: string; box?: string }> = {
  name: { value: 'Diego Martin', hint: 'Read from page 1', box: 'Contact' },
  email: { value: 'diego.martin@mareainsurance.com', hint: 'Read from page 1', box: 'Email' },
  phone: { value: '(555) 010-4410', hint: 'Read from page 1', box: 'Phone' },
  company: { value: 'Marea Insurance', hint: 'Found in your base · 3 contacts', box: 'Company' },
  role: { value: '', hint: 'Not in the document, fill it in' },
  city: { value: 'San Francisco, CA', hint: 'Read from page 1', box: 'Address' },
  value: { value: '$48,000', hint: 'Proposal total, page 2', box: 'Total value' },
  origin: { value: 'Event', hint: 'Inferred: “Digital Health Expo 2026”' },
}

const LABELS: Record<Key, string> = { name: 'Full name', email: 'Email', phone: 'Phone', company: 'Company', role: 'Job title', city: 'City', value: 'Estimated value', origin: 'Source' }

export function FromDocumentDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const [step, setStep] = useState<Step>('pick')
  const [form, setForm] = useState<Record<Key, string>>(() => Object.fromEntries(Object.entries(READ).map(([k, v]) => [k, v.value])) as Record<Key, string>)
  const [focus, setFocus] = useState<Key | null>(null)
  const [owner, setOwner] = useState(OWNERS[2].value)
  const [tried, setTried] = useState(false)
  const roleRef = useRef<HTMLInputElement>(null)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const reset = () => { setStep('pick'); setTried(false); setFocus(null); setForm(Object.fromEntries(Object.entries(READ).map(([k, v]) => [k, v.value])) as Record<Key, string>) }
  const close = (o: boolean) => { onOpenChange(o); if (!o) window.setTimeout(reset, 300) }
  const read = () => { setStep('reading'); timer.current = window.setTimeout(() => setStep('review'), 1400) }
  const missing = !form.role.trim()
  const first = owner.split(' ')[0]
  const create = () => {
    setTried(true)
    if (missing) { roleRef.current?.focus(); return }
    toast(`${form.name} created and assigned to ${first}`)
    close(false)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={close}
      className="sm:w-[min(920px,calc(100%-32px))]"
      title="New contact from a document"
      description="The agent reads the PDF and fills in the fields. Review and create the contact."
      footer={step === 'review' && (
        <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-center">
          <p className="flex flex-1 items-center gap-1.5 text-xs text-fg-3"><Info className="size-3.5 shrink-0" aria-hidden />Highlighted fields came from the document. You can edit any of them.</p>
          <div className="flex gap-2">
            <Button className="flex-1 sm:flex-none" onClick={() => close(false)}>Cancel</Button>
            <Button className="flex-1 sm:flex-none" variant="primary" onClick={create}>Create and assign to {first}</Button>
          </div>
        </div>
      )}
    >
      {step === 'pick' && (
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_240px]">
          <label className="flex min-h-[200px] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-out bg-g2 p-6 text-center hover:bg-g3">
            <span className="grid size-11 place-items-center rounded-xl bg-soft text-ink"><Upload className="size-5" aria-hidden /></span>
            <b className="font-medium">Drop a proposal, contract or business card here</b>
            <span className="text-xs text-fg-3">PDF or image, up to 10 MB</span>
            <input type="file" accept=".pdf,image/*" className="sr-only" onChange={(e) => e.target.files?.length && read()} />
          </label>
          <div className="rounded-2xl border border-line bg-g2 p-4">
            <p className="text-[11px] tracking-[.08em] text-fg-3 uppercase">Sample document</p>
            <button type="button" onClick={read} className="mt-2 flex w-full items-center gap-2.5 rounded-xl border border-line bg-glass p-2.5 text-left hover:bg-g3">
              <FileText className="size-5 shrink-0 text-fg-2" aria-hidden />
              <span className="min-w-0"><b className="block truncate text-[13px] font-medium">proposal_marea.pdf</b><span className="text-xs text-fg-3">2 pages · 184 KB</span></span>
            </button>
            <p className="mt-2.5 text-xs text-fg-3">One field is missing from the document, so you can see how the agent flags it.</p>
          </div>
        </div>
      )}

      {step !== 'pick' && (
        <div className="grid gap-4 md:grid-cols-[300px_minmax(0,1fr)]">
          <DocPreview reading={step === 'reading'} focus={focus} />
          {step === 'reading' ? (
            <div className="grid place-items-center gap-2 py-10 text-center text-fg-2" aria-live="polite"><Spinner /><span className="text-[13px]">Reading proposal_marea.pdf…</span></div>
          ) : (
            <div className="animate-rise">
              <div className="grid gap-x-3 sm:grid-cols-2">
                {(Object.keys(LABELS) as Key[]).map((k) => {
                  const bad = k === 'role' && missing
                  const fromDoc = !!READ[k].box || k === 'company'
                  return (
                    <Field key={k} label={LABELS[k]} required={k === 'name' || k === 'role'} error={bad && tried ? 'Not in the document. Fill in the job title to create the contact' : undefined} hint={<span className={bad ? 'text-warn' : undefined}>{READ[k].hint}</span>}>
                      {k === 'origin' ? (
                        <Select value={form.origin} onChange={(v) => setForm((f) => ({ ...f, origin: v }))} options={['Event', 'Inbound', 'Referral', 'Outbound'].map((o) => ({ value: o, label: o }))} />
                      ) : (
                        <Input
                          ref={k === 'role' ? roleRef : undefined}
                          value={form[k]}
                          placeholder={k === 'role' ? 'E.g. Head of Purchasing' : undefined}
                          onFocus={() => setFocus(k)}
                          onBlur={() => setFocus(null)}
                          onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))}
                          className={cn(fromDoc && form[k] === READ[k].value && 'bg-warn/[.06]', bad && 'border-warn')}
                          trailing={bad ? <TriangleAlert className="size-4 text-warn" aria-hidden /> : undefined}
                        />
                      )}
                    </Field>
                  )
                })}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-g2 p-3">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-g3 text-fg-2" aria-hidden><Bot className="size-4" /></span>
                <p className="min-w-0 flex-1 text-[12.5px]"><b className="font-medium">The routing agent suggests {owner}</b><span className="block text-xs text-fg-3">Covers Insurance on the West Coast · 12 active accounts · replies in 2 h on average</span></p>
                <div className="w-full sm:w-44"><Select size="sm" aria-label="Change owner" value={owner} onChange={setOwner} options={OWNERS} renderValue={() => 'Change'} /></div>
              </div>
            </div>
          )}
        </div>
      )}
    </Dialog>
  )
}

/** PDF thumbnail with the extracted passages highlighted; the focused field's passage is stronger. */
function DocPreview({ reading, focus }: { reading: boolean; focus: Key | null }) {
  const box = (label: string, value: string, wide?: boolean) => {
    const k = (Object.keys(READ) as Key[]).find((x) => READ[x].box === label)
    const on = !reading && k && focus === k
    return (
      <div className={cn('rounded-md border px-2 py-1.5 transition-colors', wide && 'col-span-2', reading ? 'border-[#e5e7eb] bg-[#f6f7f8]' : on ? 'border-[#ea580c] bg-[#ea580c]/15' : 'border-[#ea580c]/35 bg-[#ea580c]/[.07]')}>
        <span className="block text-[9.5px] text-[#6b7280]">{label}</span>
        <b className="block truncate text-[11px] font-medium text-[#111316]">{value}</b>
      </div>
    )
  }
  return (
    <div className="relative hidden overflow-hidden rounded-2xl border border-line bg-g2 p-3 md:block">
      <div className="rounded-lg bg-white p-3 text-[#111316] shadow-[0_8px_24px_-12px_rgb(0_0_0/.35)]">
        <div className="mb-2.5 flex items-center justify-between"><b className="text-[12px] font-semibold">Sales proposal</b><span className="text-[9.5px] text-[#6b7280]">Marea Insurance</span></div>
        <div className="grid grid-cols-2 gap-1.5">
          {box('Contact', 'Diego Martin')}
          {box('Company', 'Marea Insurance')}
          {box('Email', 'diego.martin@marea…', true)}
          {box('Phone', '(555) 010-4410')}
          {box('Address', 'San Francisco, CA')}
          {box('Total value', '$48,000', true)}
        </div>
        <div className="mt-2.5 grid gap-1">{[90, 76, 84, 60].map((w) => <i key={w} className="block h-1.5 rounded bg-[#eceef1]" style={{ width: `${w}%` }} />)}</div>
      </div>
      {reading && <span className="absolute inset-x-3 top-3 h-10 rounded-lg bg-gradient-to-b from-transparent via-[#ea580c]/25 to-transparent [animation:doc-scan_1.4s_var(--ease-in-out)_infinite]" aria-hidden />}
      <p className="mt-2.5 flex items-center gap-1.5 text-xs text-fg-3"><FileText className="size-3.5" aria-hidden />proposal_marea.pdf · 2 pages</p>
    </div>
  )
}
