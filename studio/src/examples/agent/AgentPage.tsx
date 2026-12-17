import { useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { useNavigate } from 'react-router'
import { Bot, ChevronLeft, ChevronRight, Plus, Send, Sparkles } from 'lucide-react'
import {
  Badge,
  Button,
  Field,
  GlassCard,
  IconButton,
  Input,
  SegmentedControl,
  Select,
  Slider,
  Stepper,
  Switch,
  Textarea,
  cn,
  toast,
} from '@/ui'
import { currentTenant, useTheme } from '@/app/theme'

type ToolKey = 'contacts' | 'schedule' | 'deals' | 'handoff' | 'kb' | 'files'
type ModelKey = 'fast' | 'bal' | 'deep'
type LangKey = 'pt-BR' | 'en-US' | 'es-ES'
type LenKey = 'short' | 'med' | 'long'

const STEP_LABELS = ['Details', 'Model', 'Tools', 'Prompt', 'Review']
const CHANNELS = ['WhatsApp', 'Instagram', 'Website chat', 'Email'] as const
const COLORS = ['#7AA7FF', '#1FCB8E', '#D8F35E', '#F2B33D', '#E58AB3', '#B6A4F0'] as const

const LANGS: { value: LangKey; label: string; description: string }[] = [
  { value: 'pt-BR', label: 'Português (Brasil)', description: 'pt-BR' },
  { value: 'en-US', label: 'English (US)', description: 'en-US' },
  { value: 'es-ES', label: 'Español', description: 'es-ES' },
]

const MODELS: { k: ModelKey; name: string; desc: string; speed: string; cost: string; rec?: boolean }[] = [
  { k: 'fast', name: 'Fast', desc: 'Quick answers for simple questions and triage.', speed: 'Very fast', cost: 'Low cost' },
  { k: 'bal', name: 'Balanced', desc: 'Solid reasoning at a moderate cost. Great for sales.', speed: 'Fast', cost: 'Medium cost', rec: true },
  { k: 'deep', name: 'Deep reasoning', desc: 'For complex deals and long analyses.', speed: 'Slower', cost: 'High cost' },
]

const TOOLS: { k: ToolKey; label: string; desc: string; color: string }[] = [
  { k: 'contacts', label: 'Look up contacts', desc: "Reads the customer's record, history and deals", color: '#7AA7FF' },
  { k: 'schedule', label: 'Book meetings', desc: 'Books open slots straight into the Calendar', color: '#4CC38A' },
  { k: 'deals', label: 'Create deals', desc: 'Opens a deal on the board when there is interest', color: '#B6A4F0' },
  { k: 'handoff', label: 'Hand over to a human', desc: 'Hands the chat to the team with a summary', color: '#F2A93B' },
  { k: 'kb', label: 'Knowledge base', desc: 'Answers based on your docs and FAQs', color: '#3FBFA8' },
  { k: 'files', label: 'Send files', desc: 'Sends approved proposals and materials', color: '#E58AB3' },
]

const SNIPPETS = [
  'Friendly, direct tone',
  'Always confirm name and email',
  'Never negotiate prices; hand over to the team',
  'Offer to book a demo',
]

type AgentForm = {
  name: string
  desc: string
  color: string
  channels: string[]
  lang: LangKey
  model: ModelKey
  temp: number
  len: LenKey
  tools: Record<ToolKey, boolean>
  prompt: string
}

type Msg = { from: 'in' | 'bot'; text: string }

const initial = (): AgentForm => ({
  name: '',
  desc: '',
  color: COLORS[0],
  channels: ['WhatsApp', 'Website chat'],
  lang: 'en-US',
  model: 'bal',
  temp: 40,
  len: 'med',
  tools: { contacts: true, schedule: true, deals: false, handoff: true, kb: false, files: false },
  prompt: '',
})

function langWord(l: LangKey): string {
  return l === 'en-US' ? 'English' : l === 'es-ES' ? 'Spanish' : 'Portuguese'
}
function lenWord(l: LenKey): string {
  return l === 'short' ? 'short' : l === 'long' ? 'detailed' : 'to the point'
}
function lenLabel(l: LenKey): string {
  return l === 'short' ? 'Short' : l === 'long' ? 'Detailed' : 'Medium'
}

function promptTemplate(f: AgentForm, tenantName: string): string {
  const name = f.name.trim() || 'Your agent'
  return (
    `You are ${name}, the AI agent at ${tenantName}.\n` +
    `Be welcoming in ${langWord(f.lang)} and keep your answers ${lenWord(f.len)}.\n` +
    'Your goal is to understand what the customer needs, log the details in the CRM and offer the next step.'
  )
}

function reply(q: string, f: AgentForm): string {
  const t = q.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  if ((t.includes('demo') || t.includes('book') || t.includes('meeting')) && f.tools.schedule)
    return 'Sure! I have Thursday at 10:00 or 15:00. Which works better for you?'
  if ((t.includes('price') || t.includes('cost') || t.includes('discount')) && f.prompt.includes('Never negotiate prices'))
    return "For pricing, I'll bring in someone from our sales team. Is right now okay?"
  if (t.includes('human') || t.includes('agent'))
    return f.tools.handoff
      ? "No problem! I'm handing this chat to someone on the team, with a summary of what we covered."
      : 'I can keep helping you here. What do you need?'
  return 'Got it! I can help with that. Could you share your name and email so I can log your request?'
}

/** "New agent" assistant: 5 steps. */
export default function AgentPage() {
  const nav = useNavigate()
  const tenant = currentTenant(useTheme((s) => s.tenant))

  const [step, setStep] = useState(0)
  const [maxReached, setMaxReached] = useState(0)
  const [dir, setDir] = useState<'f' | 'b'>('f')
  const [form, setForm] = useState<AgentForm>(() => initial())
  const [errs, setErrs] = useState<Partial<Record<'name' | 'tools' | 'prompt', string>>>({})
  const [chat, setChat] = useState<Msg[]>([])
  const [testQ, setTestQ] = useState('')
  const [testing, setTesting] = useState(false)
  const [publishing, setPublishing] = useState(false)
  const [published, setPublished] = useState(false)
  const prevStep = useRef(0)

  const setF = <K extends keyof AgentForm>(k: K, v: AgentForm[K]) => {
    setForm((f) => ({ ...f, [k]: v }))
    setErrs({})
  }

  const go = (i: number) => {
    setDir(i >= prevStep.current ? 'f' : 'b')
    prevStep.current = i
    setStep(i)
    setMaxReached((m) => Math.max(m, i))
    setErrs({})
    // Autofill prompt when arriving at step 4 for the first time
    if (i === 3) {
      setForm((f) => (f.prompt.trim() ? f : { ...f, prompt: promptTemplate(f, tenant.name) }))
    }
  }

  const validate = (): typeof errs | null => {
    if (step === 0 && !form.name.trim()) return { name: 'Give the agent a name.' }
    if (step === 2 && !Object.values(form.tools).some(Boolean)) return { tools: 'Turn on at least one tool.' }
    if (step === 3 && form.prompt.trim().length < 30) return { prompt: 'Write instructions with at least 30 characters.' }
    return null
  }

  const onNext = () => {
    const e = validate()
    if (e) {
      setErrs({})
      setTimeout(() => setErrs(e), 10)
      return
    }
    if (step < 4) {
      go(step + 1)
      return
    }
    if (publishing) return
    setPublishing(true)
    setTimeout(() => {
      setPublishing(false)
      setPublished(true)
      toast(`${form.name.trim() || 'Your agent'} published`)
    }, 1200)
  }

  const onTest = () => {
    const q = testQ.trim()
    if (!q) return
    setChat((c) => [...c, { from: 'in', text: q }])
    setTestQ('')
    setTesting(true)
    setTimeout(() => {
      setTesting(false)
      setChat((c) => [...c, { from: 'bot', text: reply(q, form) }])
    }, 900)
  }

  const onTestKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      onTest()
    }
  }

  const toolsOn = useMemo(() => TOOLS.filter((t) => form.tools[t.k]).map((t) => t.label), [form.tools])
  const agentName = form.name.trim() || 'Your agent'

  const reset = () => {
    setForm(initial())
    setChat([])
    setStep(0)
    setMaxReached(0)
    setPublished(false)
    prevStep.current = 0
  }

  const paneClass = cn(
    'min-h-[240px]',
    dir === 'f' ? 'animate-[slide-in-x_.45s_var(--ease-out-expo)_both]' : 'animate-[slide-in-x-back_.45s_var(--ease-out-expo)_both]',
  )

  return (
    <>
      <style>{`
        @keyframes slide-in-x { from { transform: translateX(28px); opacity: 0 } to { transform: none; opacity: 1 } }
        @keyframes slide-in-x-back { from { transform: translateX(-28px); opacity: 0 } to { transform: none; opacity: 1 } }
      `}</style>
      <header className="stagger flex flex-wrap items-end justify-between gap-4">
        <div>
          <button
            type="button"
            className="mb-1 rounded-lg px-1 py-0.5 text-[12.5px] text-fg-2 hover:bg-soft hover:text-ink"
            onClick={() => nav('/settings')}
          >
            ← Settings
          </button>
          <h1 className="text-2xl font-medium tracking-tight sm:text-[32px]">New agent</h1>
          <p className="max-w-xl text-[13.5px] text-fg-2">
            Create an AI agent that answers on your channels, reads the CRM and hands the chat to your team when needed.
          </p>
        </div>
        <Badge tone="neutral">
          {published ? 'Published' : `Step ${step + 1} of 5`}
        </Badge>
      </header>

      <GlassCard padding="sm">
        <Stepper
          steps={STEP_LABELS}
          current={step}
          completed={published}
          maxReached={maxReached}
          onStepClick={(i) => {
            if (published) return
            if (i <= maxReached) go(i)
          }}
        />
      </GlassCard>

      <GlassCard className="z-[4]">
        {!published && step === 0 && (
          <div className={paneClass} key="s0">
            <h3 className="text-[14.5px] font-medium">Details</h3>
            <p className="mb-4 text-xs text-fg-3">How the agent introduces itself and where it works.</p>
            <div className="grid gap-x-4 sm:grid-cols-2">
              <Field label="Agent name" required error={errs.name}>
                <Input
                  placeholder="E.g. Lia, sales assistant"
                  value={form.name}
                  onChange={(e) => setF('name', e.target.value)}
                />
              </Field>
              <Field label="Main language">
                <Select
                  aria-label="Main language"
                  value={form.lang}
                  onChange={(v) => setF('lang', v as LangKey)}
                  options={LANGS}
                />
              </Field>
              <Field label="Description" className="sm:col-span-2">
                <Textarea
                  placeholder="What does this agent do? E.g. qualifies website leads and books demos."
                  value={form.desc}
                  onChange={(e) => setF('desc', e.target.value)}
                />
              </Field>
              <Field label="Avatar color">
                <div className="flex flex-wrap gap-2">
                  {COLORS.map((c) => {
                    const on = form.color === c
                    return (
                      <button
                        key={c}
                        type="button"
                        aria-pressed={on}
                        aria-label={`Color ${c}`}
                        onClick={() => setF('color', c)}
                        className={cn(
                          'size-9 rounded-full border-2 transition-transform duration-200 hover:scale-105',
                          on ? 'border-fg shadow-[0_0_0_3px_var(--soft)]' : 'border-transparent',
                        )}
                        style={{ background: c }}
                      />
                    )
                  })}
                </div>
              </Field>
              <Field label="Support channels">
                <div className="flex flex-wrap gap-2">
                  {CHANNELS.map((c) => {
                    const on = form.channels.includes(c)
                    return (
                      <button
                        key={c}
                        type="button"
                        aria-pressed={on}
                        onClick={() =>
                          setF('channels', on ? form.channels.filter((x) => x !== c) : [...form.channels, c])
                        }
                        className={cn(
                          'min-h-10 rounded-full border px-3 text-xs transition-colors md:min-h-8',
                          on ? 'border-accent bg-accent text-accent-fg' : 'border-line bg-g2 text-fg-2 hover:bg-g3',
                        )}
                      >
                        {c}
                      </button>
                    )
                  })}
                </div>
              </Field>
            </div>
          </div>
        )}

        {!published && step === 1 && (
          <div className={paneClass} key="s1">
            <h3 className="text-[14.5px] font-medium">Model</h3>
            <p className="mb-4 text-xs text-fg-3">Pick the balance between speed, cost and depth.</p>
            <div className="grid gap-3 sm:grid-cols-3">
              {MODELS.map((m) => {
                const on = form.model === m.k
                return (
                  <button
                    key={m.k}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setF('model', m.k)}
                    className={cn(
                      'flex flex-col gap-2 rounded-[16px] border bg-g2 p-4 text-left transition-colors hover:bg-g3',
                      on ? 'border-accent shadow-[0_0_0_3px_var(--soft)]' : 'border-line',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <b className="font-semibold">{m.name}</b>
                      {m.rec && <Badge tone="success">Recommended</Badge>}
                    </div>
                    <span className="text-xs text-fg-3">{m.desc}</span>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <Badge tone="neutral">{m.speed}</Badge>
                      <Badge tone="neutral">{m.cost}</Badge>
                    </div>
                  </button>
                )
              })}
            </div>
            <div className="mt-4 grid gap-x-4 sm:grid-cols-2">
              <Field
                label={`Creativity · ${form.temp}% · ${form.temp < 30 ? 'precise' : form.temp < 65 ? 'balanced' : 'creative'}`}
                hint="Lower = more predictable answers"
              >
                <Slider
                  label="Creativity"
                  value={form.temp}
                  onChange={(v) => setF('temp', v)}
                  step={5}
                />
              </Field>
              <Field label="Answer length">
                <SegmentedControl
                  aria-label="Answer length"
                  value={form.len}
                  onChange={(v) => setF('len', v)}
                  options={[
                    { value: 'short', label: 'Short' },
                    { value: 'med', label: 'Medium' },
                    { value: 'long', label: 'Detailed' },
                  ]}
                />
              </Field>
            </div>
          </div>
        )}

        {!published && step === 2 && (
          <div className={paneClass} key="s2">
            <h3 className="text-[14.5px] font-medium">Tools</h3>
            <p className="mb-2 text-xs text-fg-3">What the agent can do in the CRM during a chat.</p>
            {errs.tools && (
              <p role="alert" className="mb-3 rounded-[10px] bg-bad/15 px-3 py-2 text-[12.5px] text-bad">
                {errs.tools}
              </p>
            )}
            <div className="flex flex-col gap-2">
              {TOOLS.map((t) => {
                const on = form.tools[t.k]
                return (
                  <div
                    key={t.k}
                    className="flex items-center gap-3 rounded-[13px] border border-line bg-g2 px-3 py-2.5"
                  >
                    <span
                      className="grid size-9 shrink-0 place-items-center rounded-[11px]"
                      style={{ background: `${t.color}26`, color: t.color }}
                      aria-hidden
                    >
                      <span className="size-2 rounded-full" style={{ background: t.color }} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <b className="block text-[13.5px] font-medium">{t.label}</b>
                      <span className="text-xs text-fg-3">{t.desc}</span>
                    </div>
                    <Switch
                      checked={on}
                      onCheckedChange={(v) => setF('tools', { ...form.tools, [t.k]: v })}
                      label={t.label}
                    />
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {!published && step === 3 && (
          <div className={paneClass} key="s3">
            <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="min-w-0">
                <h3 className="text-[14.5px] font-medium">Prompt</h3>
                <p className="mb-3 text-xs text-fg-3">Instructions the agent follows in every conversation.</p>
                <div className="mb-2 flex flex-wrap gap-2">
                  {SNIPPETS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() =>
                        setF('prompt', (form.prompt.trim() ? form.prompt.trim() + '\n' : '') + '- ' + s + '.')
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-g2 px-3 py-1.5 text-xs text-fg-2 hover:bg-g3"
                    >
                      <Plus className="size-3" aria-hidden /> {s}
                    </button>
                  ))}
                </div>
                <Textarea
                  aria-label="Agent instructions"
                  value={form.prompt}
                  onChange={(e) => setF('prompt', e.target.value)}
                  className="min-h-[220px]"
                />
                <div className="mt-1 flex items-center justify-between gap-2 text-[11.5px]">
                  {errs.prompt ? (
                    <span className="text-bad">{errs.prompt}</span>
                  ) : (
                    <span className="text-fg-3">At least 30 characters</span>
                  )}
                  <span className="ml-auto text-fg-3">{form.prompt.length} characters</span>
                </div>
              </div>
              <div className="min-w-0">
                <span className="mb-1 block text-xs text-fg-2">Chat preview</span>
                <div className="flex min-h-[260px] flex-col rounded-[16px] border border-line bg-g2">
                  <div className="flex items-center gap-2 border-b border-line px-3 py-2.5">
                    <span
                      className="grid size-7 shrink-0 place-items-center rounded-full font-semibold text-[#0B0B0B]"
                      style={{ background: form.color }}
                      aria-hidden
                    >
                      {agentName.charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <b className="block truncate text-[13px] font-medium">{agentName}</b>
                      <span className="text-[11px] text-fg-3">AI agent · preview</span>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col gap-2 overflow-auto p-3">
                    <ChatBubble side="in">Hi! I'd like to know about your plans.</ChatBubble>
                    <ChatBubble side="bot">
                      Hi! I'm {agentName}, from {tenant.name}.{' '}
                      {form.len === 'short'
                        ? 'Which plan are you interested in?'
                        : 'I can walk you through the plans and even book a chat with the team. How big is your team?'}
                    </ChatBubble>
                    {chat.map((m, i) => (
                      <ChatBubble key={i} side={m.from}>
                        {m.text}
                      </ChatBubble>
                    ))}
                    {testing && (
                      <div className="self-start rounded-[16px] rounded-bl-[4px] border border-line bg-pop px-3 py-2">
                        <TypingDots />
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 border-t border-line p-2">
                    <input
                      value={testQ}
                      onChange={(e) => setTestQ(e.target.value)}
                      onKeyDown={onTestKey}
                      placeholder="Try a customer message…"
                      aria-label="Test message"
                      className="h-10 min-w-0 flex-1 rounded-control border border-line bg-pop px-3 text-sm outline-none focus:border-accent focus:shadow-[0_0_0_4px_var(--soft)]"
                    />
                    <IconButton
                      round
                      size="sm"
                      variant="accent"
                      label="Send test"
                      icon={<Send className="size-4" />}
                      onClick={onTest}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {!published && step === 4 && (
          <div className={paneClass} key="s4">
            <h3 className="text-[14.5px] font-medium">Review</h3>
            <p className="mb-4 text-xs text-fg-3">Review before publishing. You can go back to any step.</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <ReviewCard title="Details" onEdit={() => go(0)}>
                <Row label="Name" value={agentName} />
                <Row label="Language" value={form.lang} />
                <Row label="Channels" value={form.channels.join(', ') || '—'} />
              </ReviewCard>
              <ReviewCard title="Model" onEdit={() => go(1)}>
                <Row label="Model" value={MODELS.find((m) => m.k === form.model)?.name ?? ''} />
                <Row label="Creativity" value={`${form.temp}%`} />
                <Row label="Answers" value={lenLabel(form.len)} />
              </ReviewCard>
              <ReviewCard title="Tools" onEdit={() => go(2)}>
                <Row label="Active" value={`${toolsOn.length} of ${TOOLS.length}`} />
                <Row label="Includes" value={toolsOn.slice(0, 3).join(', ') + (toolsOn.length > 3 ? '…' : '')} />
              </ReviewCard>
              <ReviewCard title="Prompt" onEdit={() => go(3)}>
                <Row label="Length" value={`${form.prompt.length} characters`} />
                <Row label="Opening" value={form.prompt.slice(0, 60) + (form.prompt.length > 60 ? '…' : '')} />
              </ReviewCard>
            </div>
          </div>
        )}

        {published && (
          <div className="flex flex-col items-center gap-2 py-10 text-center animate-rise">
            <span className="grid size-[76px] place-items-center rounded-full bg-accent text-accent-fg shadow-[0_0_0_10px_var(--soft)] [animation:ring-in_.55s_var(--ease-spring)_both]">
              <svg viewBox="0 0 24 24" className="size-[34px]" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" aria-hidden>
                <path d="m5 12.5 4.5 4.5L19 7.5" className="[stroke-dasharray:40] [animation:draw_.5s_.3s_both]" />
              </svg>
            </span>
            <h2 className="mt-2 text-[22px] font-medium">{agentName} is live</h2>
            <p className="max-w-md text-[13.5px] text-fg-2">
              Live on {form.channels.join(', ') || 'no channel'}. Follow its chats in Conversations, under the "AI" filter.
            </p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              <Button icon={<Bot className="size-4" />} onClick={reset}>
                Create another agent
              </Button>
              <Button variant="primary" onClick={() => nav('/conversations')}>
                Go to Conversations →
              </Button>
            </div>
          </div>
        )}

        {!published && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
            <Button
              icon={<ChevronLeft className="size-4" />}
              onClick={() => step > 0 && go(step - 1)}
              disabled={step === 0}
            >
              Back
            </Button>
            <span className="text-xs text-fg-3">Step {step + 1} of 5</span>
            <Button
              variant="primary"
              onClick={onNext}
              loading={publishing}
              icon={step < 4 ? undefined : <Sparkles className="size-4" />}
            >
              {step < 4 ? 'Continue' : publishing ? 'Publishing…' : 'Publish agent'}
              {step < 4 && <ChevronRight className="size-4" />}
            </Button>
          </div>
        )}
      </GlassCard>
    </>
  )
}

function ChatBubble({ side, children }: { side: 'in' | 'bot'; children: React.ReactNode }) {
  return (
    <div
      className={cn(
        'max-w-[85%] rounded-[16px] border px-3 py-2 text-[13px] animate-rise',
        side === 'in'
          ? 'self-end rounded-br-[4px] border-transparent bg-accent text-accent-fg'
          : 'self-start rounded-bl-[4px] border-line bg-pop text-fg',
      )}
    >
      {children}
    </div>
  )
}

function ReviewCard({
  title,
  onEdit,
  children,
}: {
  title: string
  onEdit: () => void
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-2 rounded-[14px] border border-line bg-g2 p-3">
      <div className="flex items-center justify-between gap-2">
        <b className="font-medium">{title}</b>
        <button type="button" onClick={onEdit} className="text-xs text-ink underline-offset-2 hover:underline">
          Edit
        </button>
      </div>
      <div className="flex flex-col gap-1 text-[13px]">{children}</div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-line py-1 last:border-b-0">
      <span className="text-fg-3">{label}</span>
      <b className="min-w-0 truncate text-right font-medium">{value}</b>
    </div>
  )
}

function TypingDots() {
  return (
    <span aria-hidden className="inline-flex items-center gap-0.5">
      {[0, 1, 2].map((i) => (
        <i
          key={i}
          className="inline-block size-1 rounded-full bg-fg-3 [animation:pulse-dot_1s_infinite]"
          style={{ animationDelay: `${i * 0.15}s` }}
        />
      ))}
    </span>
  )
}
