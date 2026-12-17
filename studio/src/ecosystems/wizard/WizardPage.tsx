import { useState } from 'react'
import { Check, ChevronRight, ShieldCheck, Sparkles, Wand2 } from 'lucide-react'
import { Badge, Button, GlassCard, cn } from '@/ui'

/**
 * The Wizard (E68) — the 9-step cockpit that drives a campaign from segment to launch, gated by the
 * E20 Intelligence Brain (>70 auto · 50–69 Wizard review · <50 suppress). First-party surface (no bought
 * template); built natively in the BGOP shell. Fictional demo run.
 */

const STEPS = [
  { n: 1, name: 'Segment', detail: 'Microsegment from the tattoo warehouse' },
  { n: 2, name: 'Message', detail: 'Approved-language library' },
  { n: 3, name: 'Creative', detail: 'Assemble copy · image · subject' },
  { n: 4, name: 'Channel', detail: 'Route to the cannons' },
  { n: 5, name: 'Budget', detail: 'Allocate against ROAS' },
  { n: 6, name: 'Compliance', detail: 'E10 check · WinRed/Anedot' },
  { n: 7, name: 'Forecast', detail: 'Projected Z-lift' },
  { n: 8, name: 'Gate', detail: 'E20 Brain · GO / review / suppress' },
  { n: 9, name: 'Launch', detail: 'Fire the cannon' },
]

export default function WizardPage() {
  const [active, setActive] = useState(8) // sitting on the gate

  const step = STEPS[active - 1]
  const score = 73 // E20 Brain score for this run

  return (
    <div className="grid gap-4">
      <header className="stagger flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] text-fg-3">E68 · The Wizard · cockpit</p>
          <h1 className="my-1 flex items-center gap-2 text-2xl font-medium tracking-tight sm:text-[32px]"><Wand2 className="size-6 text-[color:var(--ac)]" /> The Wizard</h1>
          <p className="text-[13.5px] text-fg-2">NC-11 · year-end match · major-donor microsegment · step {active} of 9</p>
        </div>
        <Badge tone="solid">Live run</Badge>
      </header>

      {/* Step rail */}
      <GlassCard>
        <div className="flex flex-wrap gap-2">
          {STEPS.map((s) => {
            const done = s.n < active
            const cur = s.n === active
            return (
              <button
                key={s.n}
                onClick={() => setActive(s.n)}
                className={cn(
                  'flex items-center gap-2 rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors',
                  cur ? 'border-transparent bg-accent text-accent-fg' : done ? 'border-line bg-g2 text-fg' : 'border-line text-fg-3 hover:bg-g2',
                )}
              >
                <span className={cn('grid size-5 place-items-center rounded-full text-[10px]', cur ? 'bg-white/20' : done ? 'bg-[color:var(--ac)] text-[color:var(--acTx)]' : 'bg-g3 text-fg-2')}>
                  {done ? <Check className="size-3" /> : s.n}
                </span>
                {s.name}
              </button>
            )
          })}
        </div>
      </GlassCard>

      <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        {/* Current step */}
        <GlassCard>
          <p className="text-[12px] text-fg-3">Step {step.n}</p>
          <h2 className="mt-1 text-[22px] font-semibold tracking-tight">{step.name}</h2>
          <p className="mt-1 text-[13.5px] text-fg-2">{step.detail}</p>

          <div className="mt-4 grid gap-2.5">
            {[
              ['Microsegment', 'Major donors · NC-11 · lapsed < 90d · PULSE ≥ 8'],
              ['Message', '“The year-end match doubles your gift through the 31st.”'],
              ['Channels', 'Email · Phone · Digital retarget'],
              ['Budget', '$42,000 · projected ROAS 4.3×'],
              ['Compliance', 'E10 cleared · disclaimers attached · zero PCI'],
            ].map(([k, v]) => (
              <div key={k} className="flex items-start justify-between gap-4 border-t border-line pt-2.5">
                <span className="text-[12.5px] text-fg-3">{k}</span>
                <span className="max-w-[62%] text-right text-[13px] font-medium">{v}</span>
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Gate */}
        <GlassCard className="flex flex-col">
          <div className="flex items-center gap-2">
            <ShieldCheck className="size-4 text-[color:var(--ac)]" />
            <h3 className="m-0 text-[14.5px] font-medium">E20 Brain gate</h3>
          </div>
          <div className="mt-4 flex items-end gap-2">
            <span className="tabular text-[56px] font-semibold leading-none tracking-tight text-[color:var(--ac)]">{score}</span>
            <span className="mb-1.5 text-[13px] text-fg-2">/ 100 confidence</span>
          </div>
          <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-g2">
            <div className="h-full rounded-full bg-[color:var(--ac)]" style={{ width: `${score}%` }} />
          </div>
          <div className="mt-2 flex justify-between text-[10.5px] text-fg-3">
            <span>&lt;50 suppress</span><span>50–69 review</span><span>&gt;70 auto</span>
          </div>
          <div className="mt-4 rounded-card border border-line bg-g2/60 p-3 text-[12.5px] text-fg-2">
            <Sparkles className="mb-1 inline size-3.5 text-[color:var(--ac)]" /> Above the auto line. Canary cluster 372171 intact (147 tx · $332,631.30). Clear to fire.
          </div>
          <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
            <Button variant="primary" icon={<ChevronRight className="size-4" />}>GO · launch</Button>
            <Button variant="secondary">Send to review</Button>
          </div>
        </GlassCard>
      </div>
    </div>
  )
}
