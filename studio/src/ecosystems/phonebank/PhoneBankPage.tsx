import { Phone, PhoneCall, Radio } from 'lucide-react'
import { Avatar, Badge, Button, GlassCard } from '@/ui'
import { LiveWave } from './LiveWave'

/**
 * Phone Bank (W16 cannon · E32 · E47) — AI voice-agent console. Dialtone's signature is four three.js
 * stages; rather than pull a 3D engine into the shell, the live-call voice signature is reproduced
 * natively: a streaming dual-lane waveform, the live transcript, the queue, and the agent bank.
 * Fictional demo call; no audio is played and no number is dialed.
 */

const AGENTS = [
  { id: 'persuasion', name: 'Persuasion', tone: 'a' as const, line: 'Live · 6 on call', on: true },
  { id: 'gotv', name: 'GOTV', tone: 'b' as const, line: 'Live · 3 on call', on: true },
  { id: 'fund', name: 'Fundraising', tone: 'c' as const, line: 'Live · 9 on call', on: true },
]

const QUEUE = [
  { name: 'Harold Teague', city: 'Asheville · NC-11', agent: 'Fundraising', wait: '0:00', status: 'Live' },
  { name: 'Colleen Pruitt', city: 'Boone · NC-05', agent: 'Persuasion', wait: '0:12', status: 'Ringing' },
  { name: 'Walter Benson', city: 'Waynesville · NC-11', agent: 'GOTV', wait: '0:34', status: 'Queued' },
  { name: 'Priya Raman', city: 'Charlotte · NC-12', agent: 'Fundraising', wait: '1:02', status: 'Queued' },
  { name: 'Frank Delgado', city: 'Gastonia · NC-14', agent: 'GOTV', wait: '1:48', status: 'Queued' },
]
const STATUS_TONE = { Live: 'success', Ringing: 'warning', Queued: 'neutral' } as const

const TRANSCRIPT = [
  { who: 'agent', t: '2:01', text: 'Mrs. Caldwell, the match runs through the 31st — every dollar you give is doubled tonight.' },
  { who: 'caller', t: '2:06', text: 'That does sound like good timing. Put me down for five hundred.' },
  { who: 'agent', t: '2:11', text: 'Wonderful — I can take that securely right now, or send a link to finish on your phone.' },
]

function Figure({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <GlassCard lift padding="sm">
      <p className="text-[11.5px] text-fg-3">{label}</p>
      <p className="tabular mt-0.5 text-[22px] font-semibold tracking-tight">{value}</p>
      <p className="mt-0.5 text-[11.5px] text-fg-2">{sub}</p>
    </GlassCard>
  )
}

export default function PhoneBankPage() {
  return (
    <div className="grid gap-4">
      <header className="stagger flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] text-fg-3">W16 · Phone Bank · voice agents</p>
          <h1 className="my-1 text-2xl font-medium tracking-tight sm:text-[32px]">Phone Bank</h1>
          <p className="text-[13.5px] text-fg-2">18 agents live · 42 calls on the line · the floor is running hot</p>
        </div>
        <Button variant="ghost" icon={<Radio className="size-4" />}>Listen in</Button>
      </header>

      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        {/* Live call hero */}
        <GlassCard
          padding="none"
          className="relative overflow-hidden border-white/10"
          style={{ background: 'radial-gradient(130% 120% at 25% 0%, #1b1430 0%, #0c1024 46%, #070b1a 100%)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4">
            <div className="flex items-center gap-3">
              <span className="relative grid size-10 place-items-center rounded-full bg-[color:var(--ac)] text-[color:var(--acTx)]">
                <PhoneCall className="size-5" />
                <span className="absolute -right-0.5 -top-0.5 size-2.5 animate-pulse rounded-full bg-emerald-400 ring-2 ring-[#0c1024]" />
              </span>
              <div>
                <p className="text-[14px] font-medium text-white">Margaret Caldwell <span className="text-white/45">· Pinehurst · NC-11</span></p>
                <p className="text-[12px] text-white/55">Fundraising agent · PULSE 9 · capacity $250k</p>
              </div>
            </div>
            <div className="text-right">
              <p className="tabular text-[20px] font-semibold text-white">2:14</p>
              <p className="text-[11px] text-white/50">live</p>
            </div>
          </div>

          <div className="px-5 pt-3">
            <div className="flex items-center justify-between text-[11px] text-white/45">
              <span className="flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: '#7E8CB0' }} /> Caller</span>
              <span className="flex items-center gap-1.5">Agent <span className="size-2 rounded-full bg-[color:var(--ac)]" /></span>
            </div>
            <LiveWave height={168} />
          </div>

          <div className="border-t border-white/10 px-5 py-3">
            <div className="grid gap-2">
              {TRANSCRIPT.map((l, i) => (
                <div key={i} className="flex gap-2.5 text-[12.5px]">
                  <span className="tabular w-10 shrink-0 text-white/35">{l.t}</span>
                  <span className={`shrink-0 font-medium ${l.who === 'agent' ? 'text-[color:var(--ac)]' : 'text-white/70'}`}>{l.who === 'agent' ? 'Agent' : 'Caller'}</span>
                  <span className="text-white/75">{l.text}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Badge tone="success">Pledge forming · $500</Badge>
              <Button size="sm" variant="primary">Take over</Button>
              <Button size="sm" variant="secondary">Send WinRed link</Button>
            </div>
          </div>
        </GlassCard>

        {/* Agent bank */}
        <div className="grid content-start gap-4">
          <div className="grid grid-cols-2 gap-3">
            <Figure label="Calls handled today" value="3,284" sub="+412 vs yesterday" />
            <Figure label="Pledged today" value="$84.2k" sub="612 pledges" />
            <Figure label="Avg handle time" value="2:48" sub="−0:14 vs target" />
            <Figure label="Connect rate" value="31%" sub="+2.4 pts" />
          </div>
          <GlassCard>
            <h3 className="m-0 mb-2 flex items-center gap-2 text-[14.5px] font-medium"><Phone className="size-4 text-fg-2" /> Agent bank</h3>
            <div className="grid gap-2.5">
              {AGENTS.map((a) => (
                <div key={a.id} className="flex items-center gap-3">
                  <Avatar name={a.name} tone={a.tone} size="sm" />
                  <div className="min-w-0 flex-1">
                    <p className="text-[13px] font-medium">{a.name}</p>
                    <p className="text-[11.5px] text-fg-3">{a.line}</p>
                  </div>
                  <span className="flex items-center gap-1.5 text-[11.5px] text-emerald-500">
                    <span className="size-2 animate-pulse rounded-full bg-emerald-500" /> live
                  </span>
                </div>
              ))}
            </div>
          </GlassCard>
        </div>
      </div>

      <GlassCard padding="none">
        <div className="px-4 pt-4 sm:px-[18px]">
          <h3 className="m-0 text-[14.5px] font-medium">On the line</h3>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-y border-line text-[11.5px] uppercase tracking-wide text-fg-3">
                <th className="py-2.5 pl-4 font-medium sm:pl-[18px]">Caller</th>
                <th className="px-3 py-2.5 font-medium">Agent</th>
                <th className="px-3 py-2.5 font-medium">Waiting</th>
                <th className="px-3 py-2.5 pr-4 font-medium sm:pr-[18px]">Status</th>
              </tr>
            </thead>
            <tbody>
              {QUEUE.map((q, i) => (
                <tr key={q.name} className={`text-[13px] transition-colors hover:bg-g2 ${i < QUEUE.length - 1 ? 'border-b border-line' : ''}`}>
                  <td className="py-3 pl-4 sm:pl-[18px]">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={q.name} size="sm" />
                      <div className="min-w-0"><p className="truncate font-medium">{q.name}</p><p className="text-[11.5px] text-fg-3">{q.city}</p></div>
                    </div>
                  </td>
                  <td className="px-3 py-3 text-fg-2">{q.agent}</td>
                  <td className="tabular px-3 py-3 text-fg-2">{q.wait}</td>
                  <td className="py-3 pr-4 sm:pr-[18px]"><Badge tone={STATUS_TONE[q.status as keyof typeof STATUS_TONE]}>{q.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  )
}
