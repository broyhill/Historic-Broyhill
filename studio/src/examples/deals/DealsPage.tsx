import { useState } from 'react'
import { Plus, Search } from 'lucide-react'
import { Avatar, Badge, Button, Field, Input, KanbanBoard, Select, Sheet, Slider, cn, toast } from '@/ui'
import { DEALS, OWNERS, TEMPS, money, type Deal, type Temp } from '../mocks/data'
import { useFunnel } from '../settings/funnelStore'

/** Stages come from Settings › Sales pipeline: renaming, reordering or creating stages updates the board right away. */
type DealRow = Omit<Deal, 'stage'> & { stage: string }

const short = (n: number) => `$${(n / 1e3).toLocaleString('en-US', { maximumFractionDigits: 1 })}k`

/** Deals board: drag between stages (mouse, touch with a short press, or keyboard). */
export default function DealsPage() {
  const STAGES = useFunnel((s) => s.stages)
  const [deals, setDeals] = useState<DealRow[]>(DEALS)
  const [q, setQ] = useState('')
  const [owner, setOwner] = useState('')
  const [temp, setTemp] = useState('')
  const [openId, setOpenId] = useState<string | null>(null)
  const [adding, setAdding] = useState<string | null>(null)
  const [newTitle, setNewTitle] = useState('')

  const t = q.trim().toLowerCase()
  const list = deals.filter((d) => (!t || `${d.title} ${d.company}`.toLowerCase().includes(t)) && (!owner || d.owner === owner) && (!temp || d.temp === temp))
  const open = deals.filter((d) => d.stage !== 'won')
  const weighted = open.reduce((a, d) => a + (d.value * d.prob) / 100, 0)
  const current = deals.find((d) => d.id === openId)

  const update = (id: string, patch: Partial<DealRow>) => setDeals((all) => all.map((x) => (x.id === id ? { ...x, ...patch } : x)))
  const move = (id: string, to: string) => {
    const d = deals.find((x) => x.id === id)
    if (!d || d.stage === to) return
    const st = STAGES.find((s) => s.id === to)
    if (!st) return
    update(id, { stage: to, prob: to === 'won' ? 100 : Math.max(Math.min(d.prob, 95), st.prob) })
    toast(to === 'won' ? `Deal won: ${d.title} · ${d.company}` : `${d.title} → ${st.title}`)
  }
  const add = (stage: string) => {
    const title = newTitle.trim()
    if (!title) { setAdding(null); return }
    const st = STAGES.find((s) => s.id === stage) ?? STAGES[0]
    setDeals((all) => [...all, { id: `n${Date.now()}`, title, company: 'New company', value: 10000, owner: OWNERS[0].value, temp: 'warm', prob: st.prob, due: 'Nov 30', stage }])
    setAdding(null); setNewTitle('')
    toast(`Deal created in ${st.title}`)
  }

  return (
    <>
      <header className="stagger flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] text-fg-3">Sales pipeline</p>
          <h1 className="my-1 text-2xl font-medium tracking-tight sm:text-[32px]">Deals</h1>
          <p className="text-[13.5px] text-fg-2">{open.length} open deals · {short(open.reduce((a, d) => a + d.value, 0))} in the pipeline · weighted forecast {short(weighted)}</p>
        </div>
        <Button className="w-full sm:w-auto" variant="primary" icon={<Plus className="size-4" />} onClick={() => { setAdding(STAGES[0]?.id ?? null); setNewTitle('') }}>New deal</Button>
      </header>

      <div className="glass relative z-[4] flex flex-wrap items-center gap-2.5 rounded-card p-3">
        <div className="min-w-0 flex-[1_1_240px]"><Input type="search" placeholder="Search deal or company…" aria-label="Search the board" icon={<Search className="size-4" />} value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="flex w-full gap-2 sm:w-auto">
          <div className="min-w-0 flex-1 sm:w-48 sm:flex-none"><Select size="sm" searchable aria-label="Filter by owner" value={owner} onChange={setOwner} placeholder="Owner" options={[{ value: '', label: 'All', description: 'Any owner' }, ...OWNERS]} renderValue={(s) => (s[0]?.value ? s[0].label : null)} /></div>
          <div className="min-w-0 flex-1 sm:w-44 sm:flex-none"><Select size="sm" aria-label="Filter by temperature" value={temp} onChange={setTemp} placeholder="Temperature" options={[{ value: '', label: 'Any temperature' }, ...Object.entries(TEMPS).map(([k, v]) => ({ value: k, label: v.label, color: v.color }))]} renderValue={(s) => (s[0]?.value ? s[0].label : null)} /></div>
        </div>
      </div>

      <KanbanBoard
        columns={STAGES.map((s) => { const col = list.filter((d) => d.stage === s.id); return { id: s.id, title: s.title, color: s.color, meta: `${short(col.reduce((a, d) => a + d.value, 0))} · ${s.prob}% chance` } })}
        items={list}
        getId={(d) => d.id}
        getColumn={(d) => d.stage}
        onMove={move}
        footer={(colId) =>
          adding === colId ? (
            <form className="flex gap-1.5" onSubmit={(e) => { e.preventDefault(); add(colId) }}>
              <Input autoFocus value={newTitle} onChange={(e) => setNewTitle(e.target.value)} onKeyDown={(e) => e.key === 'Escape' && setAdding(null)} placeholder="Deal title" aria-label="New deal title" className="text-[13px]" />
              <Button type="submit" size="sm" variant="primary">OK</Button>
            </form>
          ) : (
            <button type="button" onClick={() => { setAdding(colId); setNewTitle('') }} className="h-10 w-full rounded-lg text-[12.5px] text-fg-2 hover:bg-soft hover:text-ink">+ Add deal</button>
          )
        }
        renderCard={(d) => (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: TEMPS[d.temp].color }}><span className="size-2 rounded-full" style={{ background: TEMPS[d.temp].color }} aria-hidden />{TEMPS[d.temp].label}</span>
              <span className="text-xs text-fg-3">{d.due}</span>
            </div>
            <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={() => setOpenId(d.id)} className="text-left">
              <b className="block font-medium transition-colors hover:text-ink">{d.title}</b><span className="text-xs text-fg-3">{d.company}</span>
            </button>
            <div className="h-1 overflow-hidden rounded bg-g3" title={`Probability ${d.prob}%`}><i className="block h-full origin-left bg-accent [animation:grow-x_.8s_var(--ease-out-expo)_both]" style={{ width: `${d.prob}%` }} /></div>
            <div className="flex items-center justify-between"><b className="font-semibold tabular-nums">{money(d.value)}</b><Avatar name={d.owner} size="xs" /></div>
          </div>
        )}
      />

      <Sheet
        open={!!current}
        onOpenChange={(o) => !o && setOpenId(null)}
        title={current?.title ?? ''}
        description={current ? `${current.company}` : undefined}
        footer={current && (
          <>
            <Button className="flex-1" onClick={() => { setDeals((all) => all.filter((x) => x.id !== current.id)); setOpenId(null); toast(`Deal marked as lost: ${current.title}`) }}>Mark as lost</Button>
            <Button className="flex-1" variant="primary" onClick={() => { move(current.id, 'won'); setOpenId(null) }}>Mark as won</Button>
          </>
        )}
      >
        {current && (
          <>
            <div className="flex items-baseline gap-2"><span className="text-[32px] leading-none font-medium tabular-nums">{money(current.value)}</span><span className="text-xs text-fg-3">· weighted {short((current.value * current.prob) / 100)}</span></div>
            <div className="grid gap-x-3 sm:grid-cols-2">
              <Field label="Stage"><Select value={current.stage} onChange={(v) => move(current.id, v)} options={STAGES.map((s) => ({ value: s.id, label: s.title, color: s.color, description: `${s.prob}% chance` }))} /></Field>
              <Field label="Owner"><Select value={current.owner} onChange={(v) => update(current.id, { owner: v })} options={OWNERS} /></Field>
            </div>
            <div>
              <span className="mb-1.5 block text-xs text-fg-2">Temperature</span>
              <div className="flex flex-wrap gap-1.5">
                {(Object.entries(TEMPS) as [Temp, { label: string; color: string }][]).map(([k, v]) => (
                  <button key={k} type="button" aria-pressed={current.temp === k} onClick={() => update(current.id, { temp: k })} className={cn('inline-flex h-10 items-center gap-1.5 rounded-[10px] border px-3 text-[12.5px] transition-colors md:h-[34px]', current.temp === k ? 'border-accent bg-soft font-medium text-ink' : 'border-line bg-g2 text-fg-2')}>
                    <span className="size-2 rounded-full" style={{ background: v.color }} aria-hidden />{v.label}
                  </button>
                ))}
              </div>
            </div>
            <div><div className="flex justify-between text-xs text-fg-2"><span>Probability</span><b className="font-medium text-ink">{current.prob}%</b></div><Slider value={current.prob} step={5} onChange={(v) => update(current.id, { prob: v })} label="Probability" /></div>
            <div className="text-[12.5px]">
              {[['Expected close', `${current.due}, 2026`], ['Created on', 'Nov 2, 2026'], ['Last activity', 'Today, 09:42']].map(([k, v]) => <div key={k} className="flex justify-between border-b border-line py-2 last:border-0"><span className="text-fg-3">{k}</span><b className="font-medium">{v}</b></div>)}
            </div>
            <div>
              <h4 className="mb-2 text-[11px] font-semibold tracking-[.08em] text-fg-3 uppercase">Activity</h4>
              {[['Proposal sent', `${current.owner} · today`], ['Discovery meeting', 'Yesterday, 15:00'], ['Deal created', 'Nov 2, 2026']].map(([a, b], i) => (
                <div key={a} className="relative pb-3.5 pl-5 before:absolute before:top-1 before:left-0 before:size-2.5 before:rounded-full before:bg-accent">
                  <b className="font-medium">{a}</b><p className="text-xs text-fg-3">{b}</p>{i === 2 && <Badge className="mt-1">Source: Inbound</Badge>}
                </div>
              ))}
            </div>
          </>
        )}
      </Sheet>
    </>
  )
}
