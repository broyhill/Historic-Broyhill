import { useEffect, useMemo, useState } from 'react'
import { Activity, Bot, CalendarCheck2, Radio, Sparkles } from 'lucide-react'
import { Avatar, Badge, Button, GlassCard, Switch } from '@/ui'
import { OutreachMap } from './OutreachMap'
import { CITY, CITY_LIVE, cityStats } from './data'
import { simBus, simClock, simMinutes, useSimMinute } from './sim'

/**
 * Orchestration (E41 Campaign Builder · E59 Microsegment · E35) — Pitchlark's signature perspective
 * outreach map, lifted and recolored to BGOP. A business-hours band sweeps the US book east→west;
 * touches rise as crimson beams, opens flash blue, replies ripple. Fictional demo data.
 */

const AGENTS = [
  { id: 'scout', name: 'Scout', role: 'Finds & rates microsegments', color: 'a' as const },
  { id: 'quill', name: 'Quill', role: 'Writes & fires the touches', color: 'b' as const },
  { id: 'echo', name: 'Echo', role: 'Reads replies, books meetings', color: 'c' as const },
]

const SIGNALS = [
  { who: 'Teague Family Foundation', city: 'Asheville', note: 'Opened the end-of-year appeal twice', tag: 'Warm' },
  { who: 'Piedmont Growth PAC', city: 'Charlotte', note: 'Clicked the matching-gift link', tag: 'Intent' },
  { who: 'R. Vance', city: 'Hendersonville', note: 'Replied “call me after the 5th”', tag: 'Meeting' },
  { who: 'Blue Ridge Chamber', city: 'Boone', note: 'Forwarded to three board members', tag: 'Referral' },
]
const TAG_TONE = { Warm: 'warning', Intent: 'solid', Meeting: 'success', Referral: 'neutral' } as const

function Kpi({ label, value, trend }: { label: string; value: string; trend?: string }) {
  return (
    <GlassCard lift padding="sm">
      <p className="text-[11.5px] text-fg-3">{label}</p>
      <div className="mt-0.5 flex items-baseline gap-1.5">
        <span className="tabular text-[20px] font-semibold tracking-tight">{value}</span>
        {trend && <span className="tabular text-[11px] font-medium text-[color:var(--ac)]">{trend}</span>}
      </div>
    </GlassCard>
  )
}

export default function OrchestrationPage() {
  const minute = useSimMinute()
  const [agents, setAgents] = useState<Record<string, boolean>>({ scout: true, quill: true, echo: true })

  const cities = useMemo(() => cityStats(CITY, CITY_LIVE, minute), [minute])
  const inWindow = cities.filter((c) => c.inWindow)

  // Quill fires sample touches into cities that are inside business hours right now.
  useEffect(() => {
    simClock.reset(true)
    let t = 0
    const tick = () => {
      const live = cityStats(CITY, CITY_LIVE, simMinutes()).filter((c) => c.inWindow)
      if (live.length && agents.quill) {
        const c = live[Math.floor(Math.random() * live.length)]
        const r = Math.random()
        simBus.emit({ kind: r < 0.62 ? 'send' : r < 0.85 ? 'open' : 'reply', city: c.id })
      }
      t = window.setTimeout(tick, 420 + Math.random() * 520)
    }
    t = window.setTimeout(tick, 600)
    return () => window.clearTimeout(t)
  }, [agents.quill])

  return (
    <div className="grid gap-4">
      <header className="stagger flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] text-fg-3">E41 · Orchestration · outreach spine</p>
          <h1 className="my-1 text-2xl font-medium tracking-tight sm:text-[32px]">Orchestration</h1>
          <p className="text-[13.5px] text-fg-2">
            {inWindow.length} of {cities.length} markets inside send windows now · Quill is firing touches live
          </p>
        </div>
        <Button variant="ghost" icon={<Radio className="size-4" />}>Send windows</Button>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.9fr_1fr]">
        <GlassCard
          padding="none"
          className="relative overflow-hidden border-white/10"
          style={{ background: 'radial-gradient(130% 120% at 30% 0%, #1a1636 0%, #0c1024 48%, #070b1a 100%)' }}
        >
          <div className="flex flex-wrap items-start justify-between gap-2 px-5 pt-4">
            <div>
              <h3 className="m-0 flex items-center gap-2 text-[14.5px] font-medium text-white">
                <Sparkles className="size-4" style={{ color: '#E0314D' }} /> Outreach map
              </h3>
              <p className="mt-0.5 text-xs text-white/50">The book seen in perspective · the band is live send windows</p>
            </div>
          </div>
          <div className="relative h-[480px] w-full">
            <OutreachMap cities={cities} pins={[]} focus={null} quillActive={agents.quill} />
          </div>
        </GlassCard>

        <div className="grid content-start gap-4">
          <GlassCard>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[12px] text-fg-3">Meetings booked this week</p>
                <p className="tabular mt-1 text-[40px] font-semibold leading-none tracking-tight">18</p>
                <p className="mt-1 text-[12.5px] text-fg-2">of 24 target · <span className="text-[color:var(--ac)]">+5 vs last week</span></p>
              </div>
              <span className="grid size-11 place-items-center rounded-full bg-[color:var(--ac)] text-[color:var(--acTx)]">
                <CalendarCheck2 className="size-5" />
              </span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-g2">
              <div className="h-full rounded-full bg-[color:var(--ac)]" style={{ width: '75%' }} />
            </div>
          </GlassCard>

          <GlassCard>
            <h3 className="m-0 mb-2 flex items-center gap-2 text-[14.5px] font-medium"><Bot className="size-4 text-fg-2" /> Agent roster</h3>
            <div className="grid gap-2.5">
              {AGENTS.map((a) => (
                <div key={a.id} className="flex items-center gap-3">
                  <Avatar name={a.name} tone={a.color} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium">{a.name}</p>
                    <p className="truncate text-[11.5px] text-fg-3">{a.role}</p>
                  </div>
                  <Switch checked={agents[a.id]} onCheckedChange={(v) => setAgents((s) => ({ ...s, [a.id]: v }))} aria-label={`Pause or resume ${a.name}`} />
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi label="Sent today" value="2,184" trend="+8%" />
        <Kpi label="Reply rate" value="6.4%" trend="+0.7" />
        <Kpi label="Positive replies" value="142" trend="+19" />
        <Kpi label="Pipeline created" value="$482k" trend="+12%" />
      </div>

      <GlassCard>
        <h3 className="m-0 mb-1 flex items-center gap-2 text-[14.5px] font-medium"><Activity className="size-4 text-[color:var(--ac)]" /> Intent signals</h3>
        <p className="mb-3 text-xs text-fg-3">Echo's reads from live replies — add any to a sequence</p>
        <div className="grid gap-2">
          {SIGNALS.map((s) => (
            <div key={s.who} className="flex flex-wrap items-center justify-between gap-2 rounded-card border border-line px-3 py-2.5 transition-colors hover:bg-g2">
              <div className="min-w-0">
                <p className="text-[13px] font-medium">{s.who} <span className="text-fg-3">· {s.city}</span></p>
                <p className="text-[12px] text-fg-2">{s.note}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={TAG_TONE[s.tag as keyof typeof TAG_TONE]}>{s.tag}</Badge>
                <Button variant="secondary" size="sm">Add to sequence</Button>
              </div>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  )
}
