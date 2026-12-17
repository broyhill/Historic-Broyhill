import { useMemo, useState, type DragEvent as ReactDragEvent } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import {
  Avatar, Badge, Button, Dialog, Field, GlassCard, IconButton, Input, SegmentedControl, Select, Textarea, cn, toast,
} from '@/ui'
import {
  EV_STATUS, MONTHS, TEAM, TODAY, WD_LONG, WD_SHORT, addD, buildEvents, hexA, hm, mondayOf, pd, ymd,
  type CalendarEvent, type EventStatus,
} from './mocks'

type View = 'day' | 'week' | 'month'
type NewDraft = { type: string; subject: string; date: string; time: string; notes: string; owner: string | null }

const ACTIVITY_TYPES = ['Call', 'Meeting', 'Email', 'Task']
const HOUR_LABELS = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00']
const SLOT_H = 28 // px per 30 min
const DAY_MIN_START = 480 // 08:00
const SLOT_COUNT = 22 // 08:00 – 19:00 in 30 min steps
// Now = 10:40 on 2026-11-17 (fixed for the demo)
const NOW_MIN = 640
const NOW_TOP = ((NOW_MIN - DAY_MIN_START) / 30) * SLOT_H

function shiftMonth(x: string, n: number): string {
  const d = pd(x)
  return ymd(new Date(d.getFullYear(), d.getMonth() + n, 1))
}

type LaneEvent = CalendarEvent & { lane: number; lanes: number }

/** Assigns lanes to overlapping events. */
function layoutEvents(list: CalendarEvent[]): LaneEvent[] {
  const sorted = [...list].sort((a, b) => a.start - b.start)
  const out: LaneEvent[] = []
  let cluster: Array<CalendarEvent & { _lane?: number }> = []
  let clusterEnd = -1
  const flush = () => {
    const ends: number[] = []
    for (const e of cluster) {
      let li = ends.findIndex((x) => x <= e.start)
      if (li < 0) { li = ends.length; ends.push(0) }
      ends[li] = e.start + e.dur
      e._lane = li
    }
    for (const e of cluster) out.push({ ...e, lane: e._lane ?? 0, lanes: ends.length })
    cluster = []
    clusterEnd = -1
  }
  for (const e of sorted) {
    if (cluster.length && e.start >= clusterEnd) flush()
    cluster.push({ ...e })
    clusterEnd = Math.max(clusterEnd, e.start + e.dur)
  }
  flush()
  return out
}

export default function CalendarPage() {
  const [events, setEvents] = useState<CalendarEvent[]>(() => buildEvents())
  const [date, setDate] = useState(TODAY)
  const [mini, setMini] = useState(TODAY)
  const [view, setView] = useState<View>('week')
  const [hidden, setHidden] = useState<string[]>([])
  const [dragId, setDragId] = useState<string | null>(null)
  const [overKey, setOverKey] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [rescheduling, setRescheduling] = useState(false)
  const [rd, setRd] = useState('')
  const [rt, setRt] = useState('')
  const [draft, setDraft] = useState<NewDraft | null>(null)

  const vis = (e: CalendarEvent) => !hidden.includes(e.owner)

  // Visible range.
  const { rangeStart, rangeEnd } = useMemo(() => {
    const d = pd(date)
    if (view === 'day') return { rangeStart: date, rangeEnd: date }
    if (view === 'week') {
      const s = mondayOf(date)
      return { rangeStart: s, rangeEnd: addD(s, 6) }
    }
    return {
      rangeStart: ymd(new Date(d.getFullYear(), d.getMonth(), 1)),
      rangeEnd: ymd(new Date(d.getFullYear(), d.getMonth() + 1, 0)),
    }
  }, [date, view])

  const inRange = events.filter((e) => e.date >= rangeStart && e.date <= rangeEnd)
  const visibleInRange = inRange.filter(vis)
  const nValid = visibleInRange.filter((e) => e.status !== 'CANCELLED').length
  const nConf = visibleInRange.filter((e) => e.status === 'CONFIRMED').length
  const nDone = visibleInRange.filter((e) => e.status === 'DONE').length
  const nNo = visibleInRange.filter((e) => e.status === 'NO_SHOW').length
  const attendance = nDone + nNo ? `${Math.round((nDone / (nDone + nNo)) * 100)}%` : '—'

  const scopeLabel = view === 'day' ? 'this day' : view === 'week' ? 'this week' : 'this month'

  // Top title.
  const cd = pd(date)
  const title = view === 'day'
    ? `${WD_LONG[cd.getDay()]}, ${MONTHS[cd.getMonth()]} ${cd.getDate()}, ${cd.getFullYear()}`
    : view === 'week'
      ? (() => {
          const s = pd(rangeStart), e = pd(rangeEnd)
          if (s.getMonth() === e.getMonth()) return `${MONTHS[e.getMonth()]} ${s.getDate()} – ${e.getDate()}, ${e.getFullYear()}`
          return `${MONTHS[s.getMonth()].slice(0, 3)} ${s.getDate()} – ${MONTHS[e.getMonth()].slice(0, 3)} ${e.getDate()}, ${e.getFullYear()}`
        })()
      : `${MONTHS[cd.getMonth()]} ${cd.getFullYear()}`

  // Navigation.
  const goToday = () => { setDate(TODAY); setMini(TODAY) }
  const stepPrev = () => {
    if (view === 'day') setDate((d) => addD(d, -1))
    else if (view === 'week') setDate((d) => addD(d, -7))
    else { const next = shiftMonth(date, -1); setDate(next); setMini(next) }
  }
  const stepNext = () => {
    if (view === 'day') setDate((d) => addD(d, 1))
    else if (view === 'week') setDate((d) => addD(d, 7))
    else { const next = shiftMonth(date, 1); setDate(next); setMini(next) }
  }

  // Actions.
  const applyMove = (id: string, newDate: string, newStart: number, owner?: string | null) => {
    setEvents((all) => all.map((e) => {
      if (e.id !== id) return e
      const status = e.status === 'CANCELLED' || e.status === 'NO_SHOW' ? 'SCHEDULED' : e.status
      return { ...e, date: newDate, start: newStart, owner: owner || e.owner, status }
    }))
    setDragId(null); setOverKey(null)
    const nd = pd(newDate)
    toast(`Rescheduled to ${WD_SHORT[(nd.getDay() + 6) % 7]}, ${MONTHS[nd.getMonth()].slice(0, 3)} ${nd.getDate()} at ${hm(newStart)}`)
  }

  const openNew = (newDate: string, start: number, owner: string | null, contact?: string) => {
    setDraft({
      type: 'Meeting',
      subject: contact ? `Chat with ${contact.split(' ')[0]}` : '',
      date: newDate,
      time: hm(start),
      notes: '',
      owner,
    })
  }

  const createFromDraft = () => {
    if (!draft) return
    const [h, m] = draft.time.split(':').map(Number)
    const minutes = Math.max(DAY_MIN_START, Math.min(1110, Math.round((h * 60 + m) / 30) * 30))
    const ownerVal = draft.owner || TEAM[0].value
    const subject = draft.subject.trim() || `${draft.type} scheduled`
    const id = `e${Date.now()}`
    setEvents((all) => [
      ...all,
      {
        id,
        date: draft.date,
        start: minutes,
        dur: 60,
        owner: ownerVal,
        contact: subject,
        company: '',
        type: draft.type,
        title: `${draft.type} · ${subject.split(' ')[0]}`,
        status: 'SCHEDULED',
      },
    ])
    setDraft(null)
    toast('Event created')
  }

  const selected = events.find((e) => e.id === selectedId) ?? null
  const setStatus = (id: string, s: EventStatus) => setEvents((all) => all.map((e) => (e.id === id ? { ...e, status: s } : e)))

  // ---- Mini calendar ----
  const miniCells = useMemo(() => {
    const r = pd(mini)
    const first = ymd(new Date(r.getFullYear(), r.getMonth(), 1))
    const start = mondayOf(first)
    const out: Array<{ day: string; n: number; out: boolean; today: boolean; sel: boolean; has: boolean }> = []
    for (let i = 0; i < 42; i++) {
      const d = addD(start, i)
      const dd = pd(d)
      const outM = dd.getMonth() !== r.getMonth()
      if (i % 7 === 0 && i >= 28 && outM) break
      const has = events.some((e) => e.date === d && vis(e))
      out.push({ day: d, n: dd.getDate(), out: outM, today: d === TODAY, sel: d === date, has })
    }
    return out
  }, [mini, events, hidden, date]) // eslint-disable-line react-hooks/exhaustive-deps

  const md = pd(mini)
  const miniTitle = `${MONTHS[md.getMonth()]} ${md.getFullYear()}`

  // ---- Week/day grid (slots + events) ----
  type Col = { key: string; label: string; big: string; isToday: boolean; color: string; showNow: boolean; date: string; owner: string | null; events: LaneEvent[] }
  const gridCols: Col[] = useMemo(() => {
    const cols: Col[] = []
    const isHidden = (owner: string) => hidden.includes(owner)
    if (view === 'week') {
      for (let i = 0; i < 7; i++) {
        const d = addD(rangeStart, i)
        const dd = pd(d)
        const evs = events.filter((e) => e.date === d && !isHidden(e.owner))
        cols.push({
          key: `w-${d}`,
          label: WD_SHORT[i],
          big: String(dd.getDate()),
          isToday: d === TODAY,
          color: 'transparent',
          showNow: d === TODAY,
          date: d,
          owner: null,
          events: layoutEvents(evs),
        })
      }
    } else if (view === 'day') {
      for (const t of TEAM) {
        if (isHidden(t.value)) continue
        const evs = events.filter((e) => e.date === date && e.owner === t.value)
        cols.push({
          key: `d-${t.value}`,
          label: t.value,
          big: String(evs.filter((e) => e.status !== 'CANCELLED').length),
          isToday: false,
          color: t.color,
          showNow: date === TODAY,
          date,
          owner: t.value,
          events: layoutEvents(evs),
        })
      }
    }
    return cols
  }, [view, rangeStart, hidden, events, date])

  // ---- Month grid ----
  const monthCells = useMemo(() => {
    if (view !== 'month') return []
    const r = pd(date)
    const first = ymd(new Date(r.getFullYear(), r.getMonth(), 1))
    const start = mondayOf(first)
    const out: Array<{ day: string; n: number; out: boolean; today: boolean; evs: CalendarEvent[] }> = []
    for (let i = 0; i < 42; i++) {
      const d = addD(start, i)
      const dd = pd(d)
      const outM = dd.getMonth() !== r.getMonth()
      if (i % 7 === 0 && i >= 28 && outM) break
      const evs = events.filter((e) => e.date === d && vis(e)).sort((a, b) => a.start - b.start)
      out.push({ day: d, n: dd.getDate(), out: outM, today: d === TODAY, evs })
    }
    return out
  }, [view, date, events, hidden]) // eslint-disable-line react-hooks/exhaustive-deps

  // Drag handlers on the slot.
  const onSlotDragOver = (ev: ReactDragEvent<HTMLButtonElement>, key: string) => {
    ev.preventDefault()
    if (overKey !== key) setOverKey(key)
  }
  const onSlotDrop = (ev: ReactDragEvent<HTMLButtonElement>, d: string, m: number, owner: string | null) => {
    ev.preventDefault()
    let id = dragId
    try { id = id || ev.dataTransfer.getData('text/plain') } catch { /* ignore */ }
    if (id) applyMove(id, d, m, owner)
    setOverKey(null)
  }

  // New event dialog.
  const closeDraft = () => setDraft(null)
  const closeEvent = () => { setSelectedId(null); setRescheduling(false) }

  // Event dialog actions.
  const rescheduleActions = () => {
    if (!selected) return
    const [h, m] = (rt || '10:00').split(':').map(Number)
    const minutes = Math.max(DAY_MIN_START, Math.min(1110, Math.round((h * 60 + m) / 30) * 30))
    applyMove(selected.id, rd || selected.date, minutes, null)
    setRescheduling(false)
    setDate(rd || selected.date)
    closeEvent()
  }

  const startReschedule = () => {
    if (!selected) return
    setRescheduling(true)
    setRd(selected.date)
    setRt(hm(selected.start))
  }

  const eventActions = selected ? buildEventActions(selected.status, rescheduling, {
    confirm: () => { setStatus(selected.id, 'CONFIRMED'); toast('Meeting confirmed'); closeEvent() },
    cancel: () => { setStatus(selected.id, 'CANCELLED'); toast('Meeting canceled'); closeEvent() },
    done: () => { setStatus(selected.id, 'DONE'); toast('Marked as completed'); closeEvent() },
    noshow: () => { setStatus(selected.id, 'NO_SHOW'); toast('Marked as no-show'); closeEvent() },
    reopen: () => { setStatus(selected.id, 'SCHEDULED'); toast('Meeting reopened'); closeEvent() },
    reschedule: startReschedule,
    saveReschedule: rescheduleActions,
    cancelReschedule: () => setRescheduling(false),
  }) : []

  const visibleTeamCount = TEAM.length - hidden.length

  return (
    <>
      <header className="stagger flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] text-fg-3">Team · {visibleTeamCount} of {TEAM.length} people visible</p>
          <h1 className="my-1 text-2xl font-medium tracking-tight sm:text-[32px]">Calendar</h1>
          <p className="max-w-xl text-[13.5px] text-fg-2">Team meetings, demos and calls. Drag an event to reschedule it, or click an open slot to create one.</p>
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <Button className="flex-1 sm:flex-none" variant="primary" icon={<Plus className="size-4" />} onClick={() => openNew(date, 600, null)}>New event</Button>
        </div>
      </header>

      <div className="stagger grid grid-cols-2 gap-3.5 md:grid-cols-4">
        <GlassCard lift>
          <span className="text-xs text-fg-2">Total scheduled</span>
          <div className="my-2 text-[26px] font-medium tabular-nums">{nValid}</div>
          <span className="text-xs text-fg-3">{scopeLabel}</span>
        </GlassCard>
        <GlassCard lift>
          <span className="text-xs text-fg-2">Confirmed</span>
          <div className="my-2 text-[26px] font-medium tabular-nums text-ink">{nConf}</div>
          <span className="text-xs text-fg-3">waiting for their slot</span>
        </GlassCard>
        <GlassCard lift>
          <span className="text-xs text-fg-2">No-shows</span>
          <div className="my-2 text-[26px] font-medium tabular-nums text-warn">{nNo}</div>
          <span className="text-xs text-fg-3">in this period</span>
        </GlassCard>
        <GlassCard lift>
          <span className="text-xs text-fg-2">Show-up rate</span>
          <div className="my-2 text-[26px] font-medium tabular-nums">{attendance}</div>
          <span className="text-xs text-fg-3">{nDone} completed</span>
        </GlassCard>
      </div>

      <div className="stagger grid grid-cols-1 items-start gap-3.5 lg:grid-cols-[270px_minmax(0,1fr)]">
        {/* Side column — hidden below lg (1180) */}
        <aside className="hidden flex-col gap-3.5 lg:flex">
          <GlassCard>
            <div className="mb-2 flex items-center justify-between">
              <b className="text-[13.5px] font-medium">{miniTitle}</b>
              <div className="flex gap-1">
                <IconButton label="Previous month" size="sm" variant="ghost" icon={<ChevronLeft className="size-4" />} onClick={() => setMini((m) => shiftMonth(m, -1))} />
                <IconButton label="Next month" size="sm" variant="ghost" icon={<ChevronRight className="size-4" />} onClick={() => setMini((m) => shiftMonth(m, 1))} />
              </div>
            </div>
            <div className="grid grid-cols-7 gap-0.5 text-center">
              {WD_SHORT.map((w) => <span key={w} className="py-1 text-[10.5px] text-fg-3">{w}</span>)}
              {miniCells.map((c) => (
                <button
                  key={c.day}
                  type="button"
                  onClick={() => { setDate(c.day); setMini(c.day) }}
                  aria-label={`${MONTHS[pd(c.day).getMonth()]} ${c.n}`}
                  className={cn(
                    'relative h-[30px] rounded-[9px] text-xs text-fg-2 transition-colors hover:bg-g3',
                    c.out && 'opacity-35',
                    c.today && !c.sel && 'font-bold text-ink',
                    c.sel && 'bg-accent font-semibold text-accent-fg',
                    c.has && 'after:absolute after:bottom-[3px] after:left-1/2 after:-ml-[2px] after:size-1 after:rounded-full after:bg-accent',
                    c.sel && c.has && 'after:bg-accent-fg',
                  )}
                >
                  {c.n}
                </button>
              ))}
            </div>
          </GlassCard>

          <GlassCard>
            <div className="mb-1.5 flex items-center justify-between">
              <h3 className="m-0 text-[14.5px] font-medium">Team</h3>
              <button type="button" onClick={() => setHidden([])} className="text-xs font-medium text-accent hover:underline">Show everyone</button>
            </div>
            {TEAM.map((t) => {
              const on = !hidden.includes(t.value)
              const count = inRange.filter((e) => e.owner === t.value && e.status !== 'CANCELLED').length
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setHidden((h) => (h.includes(t.value) ? h.filter((x) => x !== t.value) : [...h, t.value]))}
                  aria-pressed={on}
                  className={cn('flex w-full items-center gap-2.5 rounded-[10px] p-2 text-left transition-colors hover:bg-g2', !on && 'opacity-45')}
                >
                  <span
                    className="grid size-[18px] flex-none place-items-center rounded-[6px] border-2 text-white"
                    style={{ borderColor: t.color, background: on ? t.color : 'transparent' }}
                    aria-hidden
                  >
                    {on && (
                      <svg viewBox="0 0 24 24" className="size-[11px]" aria-hidden><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth={3} /></svg>
                    )}
                  </span>
                  <Avatar name={t.value} size="sm" />
                  <span className="min-w-0 flex-1">
                    <b className="block text-[13px] font-medium">{t.value}</b>
                    <span className="text-xs text-fg-3">{count} in this period</span>
                  </span>
                </button>
              )
            })}
          </GlassCard>

          <GlassCard>
            <h3 className="mb-2 text-[14.5px] font-medium">Status</h3>
            {(Object.keys(EV_STATUS) as EventStatus[]).map((k) => (
              <div key={k} className="flex items-center gap-2 py-1 text-[12.5px] text-fg-2">
                <i className="size-[10px] rounded-[3px]" style={{ background: EV_STATUS[k].color }} aria-hidden />
                {EV_STATUS[k].label}
              </div>
            ))}
          </GlassCard>
        </aside>

        {/* Main panel */}
        <GlassCard>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={goToday}>Today</Button>
            <IconButton label="Previous period" size="sm" icon={<ChevronLeft className="size-4" />} onClick={stepPrev} />
            <IconButton label="Next period" size="sm" icon={<ChevronRight className="size-4" />} onClick={stepNext} />
            <span className="mx-2 text-[17px] font-medium">{title}</span>
            <span className="flex-1" />
            <SegmentedControl
              aria-label="View"
              value={view}
              onChange={setView}
              options={[{ value: 'day', label: 'Day' }, { value: 'week', label: 'Week' }, { value: 'month', label: 'Month' }]}
            />
          </div>

          {view !== 'month' ? (
            <div className="overflow-x-auto">
              <div className="min-w-[640px]">
                <GridView
                  cols={gridCols}
                  dragId={dragId}
                  overKey={overKey}
                  onSlotDragOver={onSlotDragOver}
                  onSlotDrop={onSlotDrop}
                  onSlotPick={openNew}
                  onEventDragStart={(e, id) => { try { e.dataTransfer.setData('text/plain', id); e.dataTransfer.effectAllowed = 'move' } catch { /* ignore */ } setDragId(id) }}
                  onEventDragEnd={() => { setDragId(null); setOverKey(null) }}
                  onEventOpen={(id) => { setSelectedId(id); setRescheduling(false) }}
                />
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-[640px]">
                <MonthView
                  cells={monthCells}
                  onOpenDay={(d) => { setDate(d); setMini(d); setView('day') }}
                  onEventOpen={(id) => { setSelectedId(id); setRescheduling(false) }}
                />
              </div>
            </div>
          )}
        </GlassCard>
      </div>

      {/* Event dialog */}
      <Dialog open={!!selected} onOpenChange={(o) => { if (!o) closeEvent() }} title={selected?.title ?? 'Event'}>
        {selected && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={toneForStatus(selected.status)} dot={EV_STATUS[selected.status].color}>{EV_STATUS[selected.status].label}</Badge>
              <Badge>{selected.type}</Badge>
            </div>
            <InfoRow label="When" value={`${WD_LONG[pd(selected.date).getDay()]}, ${MONTHS[pd(selected.date).getMonth()]} ${pd(selected.date).getDate()} · ${hm(selected.start)}–${hm(selected.start + selected.dur)}`} />
            <InfoRow label="Contact" value={`${selected.contact}${selected.company ? ` · ${selected.company}` : ''}`} />
            <InfoRow label="Owner" value={<span className="inline-flex items-center gap-2"><Avatar name={selected.owner} size="xs" />{selected.owner}</span>} />
            <InfoRow label="Duration" value={`${selected.dur} min`} />
            {rescheduling && (
              <div className="mt-2 grid grid-cols-2 gap-3">
                <Field label="New date"><Input type="date" value={rd} onChange={(e) => setRd(e.target.value)} /></Field>
                <Field label="New time"><Input type="time" step={1800} value={rt} onChange={(e) => setRt(e.target.value)} /></Field>
              </div>
            )}
            <div className="mt-1 flex flex-wrap gap-1.5">
              {eventActions.map((a) => (
                <Button key={a.label} size="sm" variant={a.variant} onClick={a.onClick}>{a.label}</Button>
              ))}
            </div>
            <div className="mt-2 flex justify-end gap-2">
              <Button onClick={closeEvent}>Close</Button>
            </div>
          </div>
        )}
      </Dialog>

      {/* New event dialog */}
      <Dialog
        open={!!draft}
        onOpenChange={(o) => { if (!o) closeDraft() }}
        title="New event"
        description="Create a quick activity: call, meeting, email or task."
        footer={
          <>
            <Button onClick={closeDraft}>Cancel</Button>
            <Button variant="primary" onClick={createFromDraft}>Create</Button>
          </>
        }
      >
        {draft && (
          <div className="flex flex-col">
            <Field label="Type">
              <div className="flex flex-wrap gap-1.5">
                {ACTIVITY_TYPES.map((t) => {
                  const on = draft.type === t
                  return (
                    <button
                      key={t}
                      type="button"
                      aria-pressed={on}
                      onClick={() => setDraft((d) => (d ? { ...d, type: t } : d))}
                      className={cn(
                        'min-h-11 rounded-control border px-3 text-[13px] transition-colors md:min-h-10',
                        on ? 'border-transparent bg-accent text-accent-fg' : 'border-line bg-g2 text-fg-2 hover:bg-g3',
                      )}
                    >
                      {t}
                    </button>
                  )
                })}
              </div>
            </Field>
            <Field label="Subject">
              <Input placeholder="E.g. proposal follow-up" value={draft.subject} onChange={(e) => setDraft((d) => (d ? { ...d, subject: e.target.value } : d))} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Date"><Input type="date" value={draft.date} onChange={(e) => setDraft((d) => (d ? { ...d, date: e.target.value } : d))} /></Field>
              <Field label="Time"><Input type="time" step={1800} value={draft.time} onChange={(e) => setDraft((d) => (d ? { ...d, time: e.target.value } : d))} /></Field>
            </div>
            <Field label="Owner">
              <Select
                aria-label="Owner"
                value={draft.owner ?? ''}
                onChange={(v) => setDraft((d) => (d ? { ...d, owner: v || null } : d))}
                options={[{ value: '', label: 'Automatic', description: 'Auto-assign' }, ...TEAM.map((t) => ({ value: t.value, label: t.value, avatar: true as const }))]}
              />
            </Field>
            <Field label="Notes">
              <Textarea placeholder="Context, next steps…" value={draft.notes} onChange={(e) => setDraft((d) => (d ? { ...d, notes: e.target.value } : d))} />
            </Field>
          </div>
        )}
      </Dialog>
    </>
  )
}

// ----- Subcomponents -----

function GridView({
  cols, dragId, overKey, onSlotDragOver, onSlotDrop, onSlotPick, onEventDragStart, onEventDragEnd, onEventOpen,
}: {
  cols: Array<{ key: string; label: string; big: string; isToday: boolean; color: string; showNow: boolean; date: string; owner: string | null; events: LaneEvent[] }>
  dragId: string | null
  overKey: string | null
  onSlotDragOver: (ev: ReactDragEvent<HTMLButtonElement>, key: string) => void
  onSlotDrop: (ev: ReactDragEvent<HTMLButtonElement>, date: string, m: number, owner: string | null) => void
  onSlotPick: (date: string, m: number, owner: string | null) => void
  onEventDragStart: (ev: ReactDragEvent<HTMLButtonElement>, id: string) => void
  onEventDragEnd: () => void
  onEventOpen: (id: string) => void
}) {
  const n = Math.max(1, cols.length)
  const gridTemplate = { gridTemplateColumns: `52px repeat(${n}, minmax(0, 1fr))` }
  const bodyH = SLOT_COUNT * SLOT_H // 616
  return (
    <div className="overflow-hidden rounded-[14px] border border-line">
      {/* Header */}
      <div className="grid border-b border-line bg-g2" style={gridTemplate}>
        <span />
        {cols.map((c) => (
          <div
            key={c.key}
            className={cn(
              'min-w-0 overflow-hidden border-l border-line px-1.5 py-2 text-center text-[11.5px] text-fg-2 text-ellipsis whitespace-nowrap',
            )}
            style={{ boxShadow: `inset 0 3px 0 ${c.color}` }}
          >
            {c.label}
            <b className={cn(
              'mx-auto mt-0.5 grid size-8 place-items-center rounded-full text-[17px] font-medium text-fg',
              c.isToday && 'bg-accent text-accent-fg',
            )}>{c.big}</b>
          </div>
        ))}
      </div>
      {/* Body */}
      <div className="relative grid max-h-[640px] overflow-auto" style={gridTemplate}>
        {/* Hour labels */}
        <div className="pr-1.5 pt-1 text-right text-[10.5px] text-fg-3">
          {HOUR_LABELS.map((h, i) => (
            <span key={h} className={cn('block', i === 0 ? '' : '-translate-y-1.5')} style={{ height: 56 }}>{h}</span>
          ))}
        </div>
        {cols.map((c) => (
          <div key={c.key} className="relative min-w-0 border-l border-line" style={{ height: bodyH }}>
            {/* Slots */}
            {Array.from({ length: SLOT_COUNT }, (_, j) => {
              const m = DAY_MIN_START + j * 30
              const key = `${c.date}|${c.owner ?? ''}|${m}`
              const half = j % 2 === 1
              return (
                <button
                  key={j}
                  type="button"
                  aria-label={`Create event at ${hm(m)}`}
                  onClick={() => onSlotPick(c.date, m, c.owner)}
                  onDragOver={(ev) => onSlotDragOver(ev, key)}
                  onDrop={(ev) => onSlotDrop(ev, c.date, m, c.owner)}
                  className={cn(
                    'block w-full border-0 bg-transparent p-0 transition-colors hover:bg-soft',
                    'border-t',
                    half ? 'border-dashed border-line/70' : 'border-line',
                    overKey === key && 'bg-soft shadow-[inset_0_0_0_2px_var(--ac)]',
                  )}
                  style={{ height: SLOT_H }}
                />
              )
            })}
            {/* Events */}
            {c.events.map((e, idx) => {
              const tmColor = (TEAM.find((t) => t.value === e.owner) ?? TEAM[0]).color
              const st = EV_STATUS[e.status]
              const top = ((e.start - DAY_MIN_START) / 30) * SLOT_H + 1
              const h = Math.max(22, (e.dur / 30) * SLOT_H - 3)
              const left = (e.lane / e.lanes) * 100 + 1
              const width = 100 / e.lanes - 2
              return (
                <button
                  key={e.id}
                  type="button"
                  draggable
                  onDragStart={(ev) => onEventDragStart(ev, e.id)}
                  onDragEnd={onEventDragEnd}
                  onClick={() => onEventOpen(e.id)}
                  aria-label={`${e.title}, ${hm(e.start)}, ${st.label}`}
                  className={cn(
                    'absolute z-[2] cursor-grab overflow-hidden rounded-[9px] border-0 border-l-[3px] px-[7px] py-1 text-left text-[11.5px] leading-[1.25] text-fg',
                    '[animation:pop-in_.4s_var(--ease-out-expo)_both] transition-[transform,box-shadow,opacity] hover:z-[3] hover:-translate-y-px hover:shadow-[0_8px_20px_-10px_rgba(0,0,0,.5)]',
                    e.status === 'CANCELLED' && 'opacity-50 [&>b]:line-through',
                    dragId === e.id && 'opacity-35',
                  )}
                  style={{
                    top, height: h, left: `${left}%`, width: `${width}%`,
                    background: hexA(tmColor, 0.22),
                    borderLeftColor: st.color,
                    animationDelay: `${Math.min(idx * 25, 400)}ms`,
                  }}
                >
                  <b className="block overflow-hidden text-ellipsis whitespace-nowrap font-semibold">{e.title}</b>
                  <span className="block overflow-hidden text-ellipsis whitespace-nowrap opacity-80">{hm(e.start)}–{hm(e.start + e.dur)}</span>
                  <span className="block overflow-hidden text-ellipsis whitespace-nowrap opacity-80">{e.owner.split(' ')[0]} · {e.contact}</span>
                </button>
              )
            })}
            {/* "Now" line */}
            {c.showNow && (
              <span
                className="pointer-events-none absolute right-0 left-0 z-[4] h-0.5 bg-[#E5484D] before:absolute before:top-[-4px] before:left-[-5px] before:size-[10px] before:rounded-full before:bg-[#E5484D] before:content-['']"
                style={{ top: NOW_TOP }}
                aria-hidden
              />
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function MonthView({
  cells, onOpenDay, onEventOpen,
}: {
  cells: Array<{ day: string; n: number; out: boolean; today: boolean; evs: CalendarEvent[] }>
  onOpenDay: (d: string) => void
  onEventOpen: (id: string) => void
}) {
  return (
    <div className="overflow-hidden rounded-[14px] border border-line">
      <div className="grid grid-cols-7">
        {WD_SHORT.map((w) => (
          <div key={w} className="border-b border-line bg-g2 p-2 text-center text-[11.5px] text-fg-3">{w}</div>
        ))}
        {cells.map((c, i) => (
          <div
            key={c.day}
            className={cn(
              'flex min-h-[116px] min-w-0 flex-col gap-[3px] border-r border-b border-line p-1.5',
              c.out && 'opacity-45',
              '[animation:rise_.4s_var(--ease-out-expo)_both]',
            )}
            style={{ animationDelay: `${i * 8}ms` }}
          >
            <button
              type="button"
              onClick={() => onOpenDay(c.day)}
              aria-label={`View ${MONTHS[pd(c.day).getMonth()]} ${c.n}`}
              className={cn(
                'grid size-[26px] place-items-center rounded-full border-0 bg-transparent p-0 text-xs font-medium text-fg transition-colors hover:bg-g3',
                c.today && 'bg-accent text-accent-fg hover:bg-accent',
              )}
            >
              {c.n}
            </button>
            {c.evs.slice(0, 3).map((e) => {
              const tmColor = (TEAM.find((t) => t.value === e.owner) ?? TEAM[0]).color
              const st = EV_STATUS[e.status]
              return (
                <button
                  key={e.id}
                  type="button"
                  onClick={() => onEventOpen(e.id)}
                  aria-label={`${e.title}, ${hm(e.start)}, ${st.label}`}
                  className="overflow-hidden rounded-md border-0 border-l-[3px] bg-transparent px-1.5 py-0.5 text-left text-[11px] text-fg text-ellipsis whitespace-nowrap transition-transform hover:translate-x-0.5"
                  style={{ background: hexA(tmColor, 0.22), borderLeftColor: st.color }}
                >
                  {hm(e.start)} {e.title}
                </button>
              )
            })}
            {c.evs.length > 3 && (
              <button type="button" onClick={() => onOpenDay(c.day)} className="border-0 bg-transparent px-1 text-left text-[11px] text-fg-3 hover:text-ink">
                +{c.evs.length - 3} more
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2.5 border-b border-line py-2 text-[12.5px] last:border-0">
      <span className="text-fg-3">{label}</span>
      <span className="font-medium">{value}</span>
    </div>
  )
}

// Helpers
function toneForStatus(s: EventStatus): 'neutral' | 'success' | 'warning' | 'danger' {
  const t = EV_STATUS[s].tone
  return t === 'ok' ? 'success' : t === 'warn' ? 'warning' : t === 'bad' ? 'danger' : 'neutral'
}

type Action = { label: string; variant: 'primary' | 'secondary' | 'ghost' | 'danger'; onClick: () => void }

function buildEventActions(
  status: EventStatus,
  rescheduling: boolean,
  fns: {
    confirm: () => void; cancel: () => void; done: () => void; noshow: () => void; reopen: () => void
    reschedule: () => void; saveReschedule: () => void; cancelReschedule: () => void
  },
): Action[] {
  if (rescheduling) {
    return [
      { label: 'Save new time', variant: 'primary', onClick: fns.saveReschedule },
      { label: 'Cancel rescheduling', variant: 'secondary', onClick: fns.cancelReschedule },
    ]
  }
  if (status === 'SCHEDULED') {
    return [
      { label: 'Confirm', variant: 'primary', onClick: fns.confirm },
      { label: 'Reschedule', variant: 'secondary', onClick: fns.reschedule },
      { label: 'Cancel', variant: 'danger', onClick: fns.cancel },
    ]
  }
  if (status === 'CONFIRMED') {
    return [
      { label: 'Mark as completed', variant: 'primary', onClick: fns.done },
      { label: 'No-show', variant: 'secondary', onClick: fns.noshow },
      { label: 'Reschedule', variant: 'secondary', onClick: fns.reschedule },
      { label: 'Cancel', variant: 'danger', onClick: fns.cancel },
    ]
  }
  if (status === 'DONE') {
    return [{ label: 'Reopen', variant: 'secondary', onClick: fns.reopen }]
  }
  return [{ label: 'Reschedule', variant: 'primary', onClick: fns.reschedule }]
}
