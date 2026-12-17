import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { AlertTriangle, CalendarDays, Check, ChevronRight, Download, Eye, EyeOff, Plus, Send, Sparkles, X } from 'lucide-react'
import { Badge, Button, CardHeader, Checkbox, FunnelFlow, GlassCard, HeatCalendar, IconButton, PaceTrack, cn, toast, useCountUp } from '@/ui'
import { useSession } from '@/app/session'

const short = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toLocaleString('en-US', { maximumFractionDigits: 2 })}M` : `$${(n / 1e3).toLocaleString('en-US', { maximumFractionDigits: 1 })}k`)
const SUGGESTIONS = ['Summarize stuck deals', "How is this month's goal going?", "What's on my day?"]

// November 2026 through the 17th: the month total is the sum of the days, and the forecast follows the same pace.
const DAILY = [0, 0, 24300, 31200, 18900, 36400, 0, 0, 22700, 41500, 28600, 33800, 47200, 0, 0, 19600, 13280]
const TODAY = DAILY.length
const MONTH = DAILY.reduce((a, b) => a + b, 0)
const TARGET = 540000
const PACE = (TARGET / 30) * TODAY
const FORECAST = (MONTH / TODAY) * 30
const STAGES = [
  { id: 'lead', label: 'Lead', count: 142, value: 2.36e6 },
  { id: 'qual', label: 'Qualified', count: 71, value: 1.44e6 },
  { id: 'prop', label: 'Proposal', count: 36, value: 918000 },
  { id: 'neg', label: 'Negotiation', count: 17, value: 486000 },
  { id: 'won', label: 'Won', count: 11, value: MONTH },
].map((s) => ({ ...s, display: short(s.value) }))
const DECISIONS = [
  { title: 'Palmera Group', value: 48000, why: 'Proposal expired 3 days ago', tone: 'bad' },
  { title: 'Stonebrook Ltd.', value: 27300, why: 'Discount above policy', tone: 'warn' },
  { title: 'Glass Pavilion', value: 164000, why: 'Closing on Thursday, 10:00', tone: 'info' },
  { title: 'Alder & Co.', value: 73500, why: 'Signed, ready to invoice', tone: 'ok' },
] as const
const DAY = [
  { time: '09:00', title: 'Palmera Group', type: 'Call' },
  { time: '10:30', title: 'Demo with Mesa Verde', type: 'Meeting' },
  { time: '13:00', title: 'Call back Juniper & Co.', type: 'Email' },
  { time: '15:00', title: 'Review the Harbor proposal', type: 'Task' },
  { time: '17:30', title: 'Quarterly review, Cedar Ridge', type: 'Meeting' },
]

function aiAnswer(q: string) {
  const t = q.toLowerCase()
  if (/stuck|decis|pend/.test(t)) return `4 deals are waiting for a decision, worth ${short(DECISIONS.reduce((a, d) => a + d.value, 0))}. The most urgent is Palmera Group: the proposal expired 3 days ago. I suggest a 7-day extension; the activity is ready to schedule.`
  if (/goal|target/.test(t)) return `You've reached ${((MONTH / TARGET) * 100).toLocaleString('en-US', { maximumFractionDigits: 1 })}% of the goal (${short(MONTH)} of ${short(TARGET)}). At this pace, November closes at about ${short(FORECAST)}, ${Math.round((FORECAST / TARGET - 1) * 100)}% above the goal.`
  if (/today|my day|calendar/.test(t)) return 'You have 5 activities today and 1 is done. Next up is the Mesa Verde demo at 10:30. I added the script and the latest emails to your notes.'
  return `Got it: “${q}”. In this template I answer about stuck deals, the monthly goal and today's schedule.`
}

export default function HomePage() {
  const user = useSession((s) => s.user)
  const nav = useNavigate()
  const [hide, setHide] = useState(false)
  const [agenda, setAgenda] = useState([true, false, false, false, false])
  const total = useCountUp(MONTH, 1500)
  const next = agenda.indexOf(false)
  const value = (n: number) => (hide ? '$•••' : short(n))

  return (
    <>
      <header className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-xl font-medium tracking-tight text-balance sm:text-[26px]">{user?.name.split(' ')[0]}, November is ahead of pace</h1>
          <p className="mt-1 text-[13.5px] text-fg-2">4 decisions are waiting for you and your next activity is {next < 0 ? 'tomorrow' : `at ${DAY[next].time}`}.</p>
        </div>
        <div className="flex shrink-0 gap-2">
          <IconButton label={hide ? 'Show values' : 'Hide values'} icon={hide ? <EyeOff className="size-4" /> : <Eye className="size-4" />} onClick={() => setHide((h) => !h)} />
          <IconButton label="Export CSV" icon={<Download className="size-4" />} onClick={() => toast('CSV export started')} />
        </div>
      </header>

      <GlassCard>
        <CardHeader title="Pipeline" description="This month's deals by stage" action={<Button size="sm" icon={<Plus className="size-4" />} onClick={() => nav('/deals')}>New deal</Button>} />
        <FunnelFlow stages={STAGES.map((s) => ({ ...s, display: value(s.value) }))} onSelect={() => nav('/deals')} />
      </GlassCard>

      <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="stagger flex min-w-0 flex-col gap-3.5">
          <AiBar />

          <GlassCard className="grid gap-6 md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            <div className="flex min-w-0 flex-col">
              <CardHeader title="November goal" description="Invoiced through the 17th" />
              <p className="text-[28px] leading-none font-medium tracking-tight tabular-nums sm:text-[34px]">{hide ? '$••••••' : Math.round(total).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })}</p>
              <p className="mt-2 mb-7 text-[13px] text-fg-2">{((MONTH / TARGET) * 100).toLocaleString('en-US', { maximumFractionDigits: 1 })}% of goal, with 13 days to go</p>
              <PaceTrack value={MONTH} target={TARGET} pace={PACE} forecast={FORECAST} format={value} />
              <p className="mt-auto flex items-center justify-between gap-3 pt-5 text-[13px] text-fg-2"><span>Forecast for the 30th</span><b className="font-medium text-fg tabular-nums">{value(FORECAST)}</b></p>
            </div>
            <HeatCalendar values={DAILY} days={30} offset={6} today={TODAY} format={value} />
          </GlassCard>

          <section>
            <h2 className="mb-2.5 text-[14.5px] font-medium">Waiting for your decision</h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {DECISIONS.map((d) => (
                <button key={d.title} type="button" onClick={() => (d.tone === 'ok' ? toast(`Invoice for ${d.title} created`) : nav('/deals'))} className="glass group flex min-w-0 items-center gap-3 rounded-2xl p-3 text-left transition-colors hover:bg-g3">
                  <span className={cn('grid size-10 shrink-0 place-items-center rounded-full', d.tone === 'bad' && 'bg-bad/15 text-bad', d.tone === 'warn' && 'bg-warn/15 text-warn', d.tone === 'ok' && 'bg-soft text-ink', d.tone === 'info' && 'bg-g3 text-fg-2')} aria-hidden>
                    {d.tone === 'ok' ? <Check className="size-4" /> : d.tone === 'info' ? <CalendarDays className="size-4" /> : <AlertTriangle className="size-4" />}
                  </span>
                  <span className="min-w-0 flex-1"><b className="block truncate text-[13px] font-medium">{d.title}</b><span className="block truncate text-xs text-fg-3">{d.why}</span></span>
                  <b className="text-[13px] font-medium tabular-nums">{value(d.value)}</b>
                  <ChevronRight className="size-4 shrink-0 text-fg-3 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </button>
              ))}
            </div>
          </section>
        </div>

        <GlassCard as="aside" className="flex flex-col">
          <CardHeader title="Your day" description={next < 0 ? 'All done for today' : `${agenda.filter(Boolean).length} of ${agenda.length} done`} action={<Badge tone="success" live>AI on</Badge>} />
          <ol className="flex flex-1 flex-col justify-between">
            {DAY.map((d, i) => (
              <li key={d.time} className="relative flex flex-1 gap-3 pb-4">
                {i < DAY.length - 1 && <i className={cn('absolute top-6 bottom-0 left-[11px] w-0.5 -translate-x-1/2 transition-colors', agenda[i] ? 'bg-accent' : 'bg-line')} aria-hidden />}
                <span className="relative z-[1] mt-0.5 grid size-[22px] shrink-0 place-items-center"><Checkbox checked={agenda[i]} onCheckedChange={(v) => setAgenda((a) => a.map((x, j) => (j === i ? v : x)))} label={`Complete ${d.title}`} /></span>
                <div className={cn('min-w-0 flex-1 transition-opacity', i === next && 'rounded-xl bg-soft p-3 -mt-1.5', agenda[i] && 'opacity-60')}>
                  <p className="flex justify-between gap-2 text-xs text-fg-3 tabular-nums"><span>{d.time}</span><span>{i === next ? 'Up next' : d.type}</span></p>
                  <b className={cn('mt-0.5 block text-[13.5px] font-medium text-pretty', agenda[i] && 'line-through')}>{d.title}</b>
                </div>
              </li>
            ))}
          </ol>
          <Button block onClick={() => nav('/calendar')}>Open calendar</Button>
        </GlassCard>
      </div>
    </>
  )
}

/** AI bar: suggestions, "thinking…" and an answer typed with a cursor. */
function AiBar() {
  const [q, setQ] = useState('')
  const [phase, setPhase] = useState<'idle' | 'think' | 'done'>('idle')
  const [answer, setAnswer] = useState('')
  const [n, setN] = useState(0)
  const timers = useRef<number[]>([])

  useEffect(() => () => timers.current.forEach((t) => clearTimeout(t)), [])
  useEffect(() => {
    if (phase !== 'done' || n >= answer.length) return
    const t = window.setTimeout(() => setN((x) => Math.min(answer.length, x + 3)), 18)
    return () => clearTimeout(t)
  }, [phase, n, answer])

  const ask = (text: string) => {
    if (!text.trim()) return
    setPhase('think'); setQ(text)
    timers.current.push(window.setTimeout(() => { setAnswer(aiAnswer(text)); setN(0); setPhase('done') }, 1200))
  }

  return (
    <div className="flex flex-col gap-2.5">
      <form onSubmit={(e) => { e.preventDefault(); ask(q) }} className="glass flex items-center gap-2.5 rounded-full py-1.5 pr-1.5 pl-2">
        <span className="grid size-[30px] shrink-0 animate-[spin_8s_linear_infinite] place-items-center rounded-full bg-[conic-gradient(var(--ac),var(--ac2),var(--ac))] text-accent-fg"><Sparkles className="size-4" aria-hidden /></span>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask the AI: “summarize stuck deals”" aria-label="Ask the AI" className="h-10 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-fg-3" />
        <Button type="submit" size="sm" variant="primary" className="rounded-full" icon={<Send className="size-4" />}><span className="max-sm:sr-only">Send</span></Button>
      </form>
      {phase === 'idle' && (
        <div className="flex flex-wrap gap-1.5">
          {SUGGESTIONS.map((s) => <button key={s} type="button" onClick={() => ask(s)} className="h-10 rounded-full border border-line bg-g2 px-3.5 text-[12.5px] text-fg-2 transition-[transform,background-color] hover:-translate-y-px hover:bg-g3 md:h-[34px]">{s}</button>)}
        </div>
      )}
      {phase === 'think' && (
        <div className="glass flex items-center gap-3 rounded-2xl px-4 py-3.5 animate-rise">
          <span className="flex gap-1" aria-hidden>{[0, 0.15, 0.3].map((d) => <i key={d} className="size-1.5 rounded-full bg-accent [animation:pulse-dot_1s_infinite]" style={{ animationDelay: `${d}s` }} />)}</span>
          <p className="text-xs text-fg-3">Analyzing your pipeline…</p>
        </div>
      )}
      {phase === 'done' && (
        <div className="glass flex items-start gap-3 rounded-2xl px-4 py-3.5 animate-rise" aria-live="polite">
          <span className="grid size-[26px] shrink-0 place-items-center rounded-full bg-accent text-accent-fg"><Sparkles className="size-3.5" aria-hidden /></span>
          <p className="min-h-5 flex-1 text-[13.5px] leading-relaxed">{answer.slice(0, n)}{n < answer.length && <span className="ml-0.5 inline-block h-[15px] w-0.5 animate-pulse bg-accent align-[-2px]" />}</p>
          <IconButton size="sm" label="Close answer" icon={<X className="size-4" />} onClick={() => { setPhase('idle'); setQ('') }} />
        </div>
      )}
    </div>
  )
}
