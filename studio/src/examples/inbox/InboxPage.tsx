import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type KeyboardEvent, type ReactNode, type RefObject } from 'react'
import {
  ArrowLeft, Bot, Calendar, Check, CheckCheck, ExternalLink, Lock, Mail, Mic, PanelRightOpen,
  Paperclip, Pencil, Phone, Plus, Search, Send, Sparkles, X,
} from 'lucide-react'
import {
  Avatar, Badge, Button, GlassCard, IconButton, Input, SegmentedControl, Select, Switch,
  cn, toast,
} from '@/ui'
import { useNavigate } from 'react-router'
import { useSession } from '@/app/session'
import { DEALS, OWNERS, STAGES, STATUSES, money } from '../mocks/data'
import {
  AI_ACTIONS, AI_REPLIES, CHANNEL_DOT, CHANNEL_LABEL, CONV_STATUS, CONV_STATUS_CHIP, CONVERSATIONS,
  MESSAGES, QUICK_REPLIES, aiTextFor,
  type AiKind, type Channel, type Conversation, type ContactStatus, type ConvStatus, type Message,
} from './mocks'

type View = 'all' | 'mine' | 'unread' | 'bot'
type Mode = 'reply' | 'note'
type SideTab = 'info' | 'ai'
type AiTurn = {
  id: string
  role: 'u' | 'a'
  kind?: AiKind
  label?: string
  text: string
  /** Characters revealed so far (streaming). Role === 'u' → === text.length. */
  n: number
}

type State = {
  convs: Conversation[]
  msgs: Record<string, Message[]>
  sel: string
  q: string
  view: View
  status: ConvStatus | ''
  mode: Mode
  draft: string
  typing: boolean
  chatOpen: boolean
  showSide: boolean
  side: SideTab
  tick: number
  rep: number
  ai: Record<string, AiTurn[]>
  aiQ: string
  aiBusy: boolean
  aiThinking: boolean
}

type Action =
  | { type: 'patch'; patch: Partial<State> }
  | { type: 'select'; id: string }
  | { type: 'markAll' }
  | { type: 'toggleBot' }
  | { type: 'toggleResolve' }
  | { type: 'transfer'; owner: string }
  | { type: 'setCst'; value: ContactStatus }
  | { type: 'pushMsg'; cid: string; msg: Message; isNote: boolean; preserveDraft: boolean }
  | { type: 'typing'; on: boolean }
  | { type: 'incoming'; cid: string; msg: Message }
  | { type: 'aiAsk'; cid: string; turn: AiTurn }
  | { type: 'aiAnswer'; cid: string; turn: AiTurn }
  | { type: 'aiReveal'; cid: string; turnId: string; chars: number }
  | { type: 'aiDone' }

function initialState(sel = 'c1'): State {
  return {
    convs: CONVERSATIONS,
    msgs: MESSAGES,
    sel,
    q: '',
    view: 'all',
    status: '',
    mode: 'reply',
    draft: '',
    typing: false,
    chatOpen: false,
    showSide: false,
    side: 'info',
    tick: 0,
    rep: 0,
    ai: {},
    aiQ: '',
    aiBusy: false,
    aiThinking: false,
  }
}

function reducer(s: State, a: Action): State {
  switch (a.type) {
    case 'patch':
      return { ...s, ...a.patch }
    case 'select':
      return {
        ...s,
        sel: a.id,
        convs: s.convs.map((c) => (c.id === a.id ? { ...c, unread: 0 } : c)),
        chatOpen: true,
        draft: '',
        typing: false,
      }
    case 'markAll':
      return { ...s, convs: s.convs.map((c) => ({ ...c, unread: 0 })) }
    case 'toggleBot':
      return { ...s, convs: s.convs.map((c) => (c.id === s.sel ? { ...c, bot: !c.bot } : c)) }
    case 'toggleResolve':
      return {
        ...s,
        convs: s.convs.map((c) =>
          c.id === s.sel ? { ...c, st: c.st === 'resolved' ? 'open' : 'resolved', wait: 0 } : c,
        ),
      }
    case 'transfer':
      return { ...s, convs: s.convs.map((c) => (c.id === s.sel ? { ...c, owner: a.owner } : c)) }
    case 'setCst':
      return { ...s, convs: s.convs.map((c) => (c.id === s.sel ? { ...c, cst: a.value } : c)) }
    case 'pushMsg': {
      const list = s.msgs[a.cid] ?? []
      return {
        ...s,
        tick: s.tick + 1,
        draft: a.preserveDraft ? s.draft : '',
        msgs: { ...s.msgs, [a.cid]: [...list, a.msg] },
        convs: s.convs.map((c) =>
          c.id === a.cid
            ? {
                ...c,
                last: (a.isNote ? 'Note: ' : 'You: ') + a.msg.text,
                tm: 'now',
                wait: 0,
                st: c.st === 'resolved' ? 'open' : c.st,
              }
            : c,
        ),
      }
    }
    case 'typing':
      return { ...s, typing: a.on }
    case 'incoming': {
      const list = s.msgs[a.cid] ?? []
      return {
        ...s,
        typing: false,
        rep: s.rep + 1,
        tick: s.tick + 1,
        msgs: { ...s.msgs, [a.cid]: [...list, a.msg] },
        convs: s.convs.map((c) =>
          c.id === a.cid
            ? { ...c, last: a.msg.text, tm: 'now', unread: s.sel === a.cid ? 0 : c.unread + 1 }
            : c,
        ),
      }
    }
    case 'aiAsk': {
      const list = s.ai[a.cid] ?? []
      return {
        ...s,
        ai: { ...s.ai, [a.cid]: [...list, a.turn] },
        aiBusy: true,
        aiThinking: true,
        aiQ: '',
        side: 'ai',
        showSide: true,
      }
    }
    case 'aiAnswer': {
      const list = s.ai[a.cid] ?? []
      return { ...s, aiThinking: false, ai: { ...s.ai, [a.cid]: [...list, a.turn] } }
    }
    case 'aiReveal': {
      const list = s.ai[a.cid] ?? []
      return {
        ...s,
        ai: {
          ...s.ai,
          [a.cid]: list.map((t) => (t.id === a.turnId ? { ...t, n: Math.min(t.text.length, a.chars) } : t)),
        },
      }
    }
    case 'aiDone':
      return { ...s, aiBusy: false }
  }
}

const CURRENT_TIME_BASE = 10 * 60 + 41 // 10:41

function hm(mins: number) {
  const h = Math.floor(mins / 60) % 24
  const m = mins % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

function waitLabel(w: number) {
  if (!w) return ''
  if (w < 60) return `waiting ${w} min`
  const h = Math.floor(w / 60)
  const r = w % 60
  return `waiting ${h}h${r ? String(r).padStart(2, '0') : ''}`
}

const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function parseDate(iso: string) {
  return new Date(`${iso}T00:00:00`)
}

/* =============================== Page =============================== */

export default function InboxPage() {
  const user = useSession((s) => s.user)
  const currentOwner = user?.name ?? 'Helena Duarte'
  const firstName = currentOwner.split(' ')[0]

  const [state, dispatch] = useReducer(reducer, undefined, () => initialState('c1'))
  const msgsRef = useRef<HTMLDivElement>(null)
  const aiLogRef = useRef<HTMLDivElement>(null)
  const timersRef = useRef<number[]>([])
  const streamRef = useRef<number | null>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [shake, setShake] = useState(false)

  const scrollMsgs = useCallback(() => {
    const t = window.setTimeout(() => {
      const el = msgsRef.current
      if (el) el.scrollTop = el.scrollHeight
    }, 40)
    return t
  }, [])

  // Auto-scroll on messages, typing, or conversation change.
  useEffect(() => {
    const t = scrollMsgs()
    return () => window.clearTimeout(t)
  }, [state.sel, state.msgs, state.typing, scrollMsgs])

  // Auto-scroll AI log.
  useEffect(() => {
    const el = aiLogRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [state.ai, state.aiThinking, state.sel, state.side])

  // Cleanup timers on unmount.
  useEffect(() => {
    const timers = timersRef
    const stream = streamRef
    return () => {
      timers.current.forEach((t) => window.clearTimeout(t))
      if (stream.current) window.clearInterval(stream.current)
    }
  }, [])

  const conv = state.convs.find((c) => c.id === state.sel) ?? state.convs[0]
  const unreadTotal = state.convs.reduce((a, c) => a + c.unread, 0)

  const filtered = useMemo(() => {
    const t = state.q.trim().toLowerCase()
    return state.convs.filter((c) => {
      if (t) {
        const hay = `${c.name} ${c.company} ${c.last}`.toLowerCase()
        if (!hay.includes(t)) return false
      }
      if (state.view === 'mine' && c.owner !== currentOwner) return false
      if (state.view === 'unread' && c.unread <= 0) return false
      if (state.view === 'bot' && !c.bot) return false
      if (state.status && c.st !== state.status) return false
      return true
    })
  }, [state.convs, state.q, state.view, state.status, currentOwner])

  const sendMessage = useCallback(
    (textArg?: string, asNote?: boolean) => {
      const text = (textArg ?? state.draft).trim()
      if (!text) {
        setShake(true)
        window.setTimeout(() => setShake(false), 300)
        return
      }
      const note = asNote ?? state.mode === 'note'
      const time = hm(CURRENT_TIME_BASE + state.tick)
      const msg: Message = {
        dir: note ? 'note' : 'out',
        text,
        time,
        day: 'Today',
        who: note ? `Internal note · ${firstName}` : '',
        tick: !note,
      }
      const cid = conv.id
      dispatch({ type: 'pushMsg', cid, msg, isNote: note, preserveDraft: textArg != null })
      if (note) {
        toast('Internal note saved')
        return
      }
      const t1 = window.setTimeout(() => dispatch({ type: 'typing', on: true }), 700)
      const t2 = window.setTimeout(() => {
        const idx = state.rep % AI_REPLIES.length
        const reply = AI_REPLIES[idx]
        const nextTime = hm(CURRENT_TIME_BASE + state.tick + 1)
        dispatch({ type: 'incoming', cid, msg: { dir: 'in', text: reply, time: nextTime, day: 'Today' } })
      }, 2500)
      timersRef.current.push(t1, t2)
    },
    [state.draft, state.mode, state.tick, state.rep, conv.id, firstName],
  )

  const runAi = useCallback(
    (kind: AiKind, q?: string) => {
      if (state.aiBusy) return
      if (kind === 'free' && !(q ?? '').trim()) return
      const cid = conv.id
      const act = AI_ACTIONS.find((a) => a.id === kind)
      const label = act ? act.label : 'Reply'
      const askText = kind === 'free' ? (q ?? '').trim() : label
      dispatch({
        type: 'aiAsk',
        cid,
        turn: { id: `u${Date.now()}`, role: 'u', text: askText, n: askText.length },
      })
      const t1 = window.setTimeout(() => {
        const full = aiTextFor(kind, conv, state.msgs[cid] ?? [], q)
        const tid = `a${Date.now()}`
        dispatch({
          type: 'aiAnswer',
          cid,
          turn: { id: tid, role: 'a', kind, label, text: full, n: 0 },
        })
        if (streamRef.current) window.clearInterval(streamRef.current)
        let revealed = 0
        const int = window.setInterval(() => {
          revealed = Math.min(full.length, revealed + 4)
          dispatch({ type: 'aiReveal', cid, turnId: tid, chars: revealed })
          if (revealed >= full.length) {
            window.clearInterval(int)
            streamRef.current = null
            dispatch({ type: 'aiDone' })
          }
        }, 18)
        streamRef.current = int
      }, 900)
      timersRef.current.push(t1)
    },
    [state.aiBusy, state.msgs, conv],
  )

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const statusOptions = useMemo(
    () => [
      { value: '', label: 'All', description: 'Any status' },
      ...CONV_STATUS.map((s) => ({
        value: s.value,
        label: s.label,
        color: s.color,
        description: s.sub(state.convs.filter((c) => c.st === s.value).length),
      })),
    ],
    [state.convs],
  )

  const viewOptions: { value: View; label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'mine', label: 'Mine' },
    { value: 'unread', label: 'Unread' },
    { value: 'bot', label: 'AI' },
  ]

  const resolveLabel = conv.st === 'resolved' ? 'Reopen' : 'Resolve'

  return (
    <>
      <header className="stagger flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] text-fg-3">Support · WhatsApp, Instagram, email and chat</p>
          <h1 className="my-1 text-2xl font-medium tracking-tight sm:text-[32px]">Conversations</h1>
          <p className="text-[13.5px] text-fg-2">
            {unreadTotal} unread · {state.convs.filter((c) => c.st === 'open').length} open · AI is handling {state.convs.filter((c) => c.bot).length} in parallel.
          </p>
        </div>
      </header>

      <div
        className={cn(
          'grid min-h-[560px] gap-3.5',
          'h-[calc(100dvh-220px)] md:h-[calc(100dvh-180px)]',
          'grid-cols-1 md:grid-cols-[300px_minmax(0,1fr)] min-[1280px]:grid-cols-[320px_minmax(0,1fr)_350px]',
        )}
      >
        {/* Conversation list */}
        <GlassCard
          as="aside"
          padding="none"
          className={cn('flex min-h-0 flex-col overflow-hidden', state.chatOpen && 'max-md:hidden')}
        >
          <div className="flex flex-col gap-2.5 border-b border-line p-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="m-0 text-[15px] font-medium">
                Conversations <span className="font-normal text-fg-3">· {unreadTotal} unread</span>
              </h2>
              <div className="flex gap-1.5">
                <IconButton
                  size="sm"
                  variant="ghost"
                  label="Mark all as read"
                  icon={<CheckCheck className="size-4" />}
                  onClick={() => {
                    dispatch({ type: 'markAll' })
                    toast('All conversations marked as read')
                  }}
                />
                <IconButton
                  size="sm"
                  variant="ghost"
                  label="New conversation"
                  icon={<Plus className="size-4" />}
                  onClick={() => toast('New conversation: pick a contact (next phase)')}
                />
              </div>
            </div>
            <Input
              type="search"
              placeholder="Search chat or contact…"
              aria-label="Search chats"
              icon={<Search className="size-4" />}
              value={state.q}
              onChange={(e) => dispatch({ type: 'patch', patch: { q: e.target.value } })}
            />
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1 overflow-hidden">
                <SegmentedControl
                  aria-label="Filter view"
                  value={state.view}
                  onChange={(v) => dispatch({ type: 'patch', patch: { view: v } })}
                  options={viewOptions}
                />
              </div>
              <div className="w-[108px] shrink-0">
                <Select
                  size="sm"
                  aria-label="Filter by status"
                  value={state.status}
                  onChange={(v) => dispatch({ type: 'patch', patch: { status: v as ConvStatus | '' } })}
                  options={statusOptions}
                  renderValue={(sel) => (sel[0]?.value ? sel[0].label : 'Status')}
                  placeholder="Status"
                />
              </div>
            </div>
          </div>
          <div className="min-h-0 flex-1 overflow-auto">
            {filtered.length === 0 ? (
              <div className="flex min-h-[220px] flex-col items-center justify-center gap-2 p-5 text-center">
                <span className="grid size-10 place-items-center rounded-full bg-g2 text-fg-3">
                  <Mail className="size-4" />
                </span>
                <b className="text-[13.5px] font-medium">No conversations here</b>
                <span className="text-xs text-fg-3">Adjust the filters.</span>
              </div>
            ) : (
              filtered.map((c, i) => (
                <ConvItem
                  key={c.id}
                  conv={c}
                  active={c.id === conv.id}
                  index={i}
                  onSelect={() => dispatch({ type: 'select', id: c.id })}
                />
              ))
            )}
          </div>
        </GlassCard>

        {/* Chat */}
        <GlassCard
          as="section"
          padding="none"
          className={cn('flex min-h-0 flex-col overflow-hidden', !state.chatOpen && 'max-md:hidden')}
        >
          <ChatHeader
            conv={conv}
            bot={conv.bot}
            onToggleBot={() => {
              dispatch({ type: 'toggleBot' })
              toast(conv.bot ? "AI paused: you're taking over" : 'AI is replying to this chat again')
            }}
            onTransfer={(v) => {
              dispatch({ type: 'transfer', owner: v })
              toast(`Conversation transferred to ${v}`)
            }}
            resolveLabel={resolveLabel}
            onToggleResolve={() => {
              const nx = conv.st === 'resolved' ? 'open' : 'resolved'
              dispatch({ type: 'toggleResolve' })
              toast(nx === 'resolved' ? 'Conversation resolved' : 'Conversation reopened')
            }}
            onBack={() => dispatch({ type: 'patch', patch: { chatOpen: false } })}
            onToggleSide={() => dispatch({ type: 'patch', patch: { showSide: !state.showSide } })}
          />
          <MessageList msgs={state.msgs[conv.id] ?? []} typing={state.typing} containerRef={msgsRef} />
          <Composer
            mode={state.mode}
            onMode={(m) => dispatch({ type: 'patch', patch: { mode: m } })}
            draft={state.draft}
            onDraft={(v) => dispatch({ type: 'patch', patch: { draft: v } })}
            onKeyDown={onKeyDown}
            placeholder={
              state.mode === 'note'
                ? 'Write a note for the team…'
                : `Write a message to ${conv.name.split(' ')[0]}…`
            }
            onQuick={(t) => dispatch({ type: 'patch', patch: { draft: t } })}
            onAttach={() => toast('Attachments and audio come in the next phase')}
            onSuggest={() => runAi('suggest')}
            onSend={() => sendMessage()}
            textareaRef={textareaRef}
            shake={shake}
          />
        </GlassCard>

        {/* Side panel */}
        <SidePanel
          conv={conv}
          tab={state.side}
          onTab={(t) => dispatch({ type: 'patch', patch: { side: t } })}
          onClose={() => dispatch({ type: 'patch', patch: { showSide: false } })}
          showSide={state.showSide}
          aiTurns={state.ai[conv.id] ?? []}
          aiThinking={state.aiThinking}
          aiBusy={state.aiBusy}
          aiQ={state.aiQ}
          onAiQ={(v) => dispatch({ type: 'patch', patch: { aiQ: v } })}
          onAiRun={(k) => runAi(k)}
          onAiSend={() => runAi('free', state.aiQ)}
          onSendToClient={(text) => sendMessage(text, false)}
          onEditInField={(text) => {
            dispatch({ type: 'patch', patch: { draft: text, mode: 'reply' } })
            toast('Suggestion copied to the composer')
            textareaRef.current?.focus()
          }}
          onSaveNote={(text) => sendMessage(text.replace(/^For the team: /, ''), true)}
          onCstChange={(v) => {
            dispatch({ type: 'setCst', value: v })
            toast('Contact status updated')
          }}
          aiLogRef={aiLogRef}
        />
      </div>
    </>
  )
}

/* =========================== Conversation list ============================ */

function ConvItem({ conv, active, index, onSelect }: {
  conv: Conversation; active: boolean; index: number; onSelect: () => void
}) {
  const owner = OWNERS.find((o) => o.value === conv.owner) ?? OWNERS[0]
  const chip = CONV_STATUS_CHIP[conv.st]
  return (
    <button
      type="button"
      onClick={onSelect}
      style={{ animationDelay: `${index * 30}ms` }}
      className={cn(
        'flex w-full items-start gap-2.5 border-b border-line px-3.5 py-3 text-left transition-colors animate-fade-in',
        'min-h-[68px] hover:bg-g2',
        active && 'bg-g2',
      )}
      aria-current={active ? 'true' : undefined}
    >
      <AvatarWithChannel name={conv.name} channel={conv.ch} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-baseline justify-between gap-2">
          <b className={cn('truncate text-[13.5px]', conv.unread ? 'font-semibold' : 'font-medium')}>{conv.name}</b>
          <span className="shrink-0 text-[11px] text-fg-3">{conv.tm}</span>
        </span>
        <span className={cn('truncate text-[12.5px]', conv.unread ? 'text-fg' : 'text-fg-2')}>{conv.last}</span>
        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
          {conv.wait > 0 && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-warn">
              <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                <circle cx="12" cy="12" r="8.5" />
                <path d="M12 7.5V12l3 2" strokeLinecap="round" />
              </svg>
              {waitLabel(conv.wait)}
            </span>
          )}
          {conv.bot && (
            <span className="rounded-md bg-soft px-1.5 py-[1px] text-[10.5px] font-semibold text-ink">AI</span>
          )}
          <Badge tone={chip.tone} className="h-5 text-[10.5px]">
            {chip.label}
          </Badge>
          <span className="ml-auto flex items-center gap-1.5">
            <Avatar name={owner.value} size="xs" />
            {conv.unread > 0 && (
              <span className="grid min-w-[18px] place-items-center rounded-full bg-accent px-1 text-[10.5px] font-bold text-accent-fg animate-[ring-in_.4s_both]">
                {conv.unread}
              </span>
            )}
          </span>
        </span>
      </span>
    </button>
  )
}

function AvatarWithChannel({ name, channel, size = 'md' }: { name: string; channel: Channel; size?: 'sm' | 'md' }) {
  return (
    <span className="relative shrink-0">
      <Avatar name={name} size={size} />
      <span
        aria-label={CHANNEL_LABEL[channel]}
        className="absolute right-[-3px] bottom-[-3px] grid size-4 place-items-center rounded-full border-2 border-bg text-white"
        style={{ background: CHANNEL_DOT[channel] }}
      >
        {channelIcon(channel)}
      </span>
    </span>
  )
}

function channelIcon(ch: Channel) {
  const cls = 'size-2'
  if (ch === 'wa') return (
    <svg viewBox="0 0 24 24" className={cls} fill="currentColor" aria-hidden>
      <path d="M12 2a10 10 0 0 0-8.6 15l-1 3.7 3.8-1A10 10 0 1 0 12 2zm5.3 14.3c-.2.6-1.2 1.2-1.8 1.3-.5.1-1 .2-3.3-.7-2.7-1-4.5-3.8-4.6-4-.2-.2-1.2-1.6-1.2-3 0-1.4.8-2.1 1-2.4.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.8 2c.1.2.1.3 0 .5 0 .2-.1.3-.3.5l-.3.3c-.2.2-.3.3-.1.6.2.3.9 1.4 1.9 2.3 1.3 1.1 2.4 1.5 2.7 1.6.3.2.5.1.6-.1.2-.2.7-.8.9-1 .2-.3.4-.2.6-.1l1.9 1c.3.1.5.2.5.3 0 .2.1.6 0 1.1z" />
    </svg>
  )
  if (ch === 'ig') return (
    <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" />
    </svg>
  )
  if (ch === 'em') return (
    <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  )
  return (
    <svg viewBox="0 0 24 24" className={cls} fill="currentColor" aria-hidden>
      <circle cx="12" cy="12" r="7" />
    </svg>
  )
}

/* ================================ Chat ================================ */

function ChatHeader({
  conv, bot, onToggleBot, onTransfer, resolveLabel, onToggleResolve, onBack, onToggleSide,
}: {
  conv: Conversation
  bot: boolean
  onToggleBot: () => void
  onTransfer: (v: string) => void
  resolveLabel: string
  onToggleResolve: () => void
  onBack: () => void
  onToggleSide: () => void
}) {
  const resolved = resolveLabel === 'Reopen'
  return (
    <div className="flex flex-wrap items-center gap-2.5 border-b border-line px-3 py-2.5 sm:px-3.5">
      <IconButton
        size="sm"
        variant="ghost"
        label="Back to the list"
        icon={<ArrowLeft className="size-4" />}
        onClick={onBack}
        className="md:hidden"
      />
      <AvatarWithChannel name={conv.name} channel={conv.ch} size="md" />
      <div className="min-w-0 flex-1">
        <b className="block truncate text-[14px] font-medium">{conv.name}</b>
        <span className="block truncate text-xs text-fg-3">{CHANNEL_LABEL[conv.ch]} · {conv.company}</span>
      </div>
      <label className="flex shrink-0 items-center gap-2 text-[12.5px] text-fg-2 max-sm:order-last max-sm:w-full max-sm:justify-end">
        AI is replying
        <Switch checked={bot} onCheckedChange={onToggleBot} label="AI is replying" />
      </label>
      <div className="w-[170px] shrink-0 max-md:hidden">
        <Select
          size="sm"
          searchable
          aria-label="Transfer conversation"
          value={conv.owner}
          onChange={onTransfer}
          options={OWNERS}
          searchPlaceholder="Transfer to…"
          renderValue={(sel) => (sel[0] ? `With ${sel[0].label.split(' ')[0]}` : 'Transfer')}
        />
      </div>
      <Button
        size="sm"
        variant={resolved ? 'secondary' : 'primary'}
        icon={<Check className="size-4" />}
        onClick={onToggleResolve}
      >
        {resolveLabel}
      </Button>
      <IconButton
        size="sm"
        variant="ghost"
        label="360° view and assistant"
        icon={<PanelRightOpen className="size-4" />}
        onClick={onToggleSide}
        className="min-[1280px]:hidden"
      />
    </div>
  )
}

/* ============================= Messages ============================== */

function MessageList({
  msgs, typing, containerRef,
}: {
  msgs: Message[]
  typing: boolean
  containerRef: RefObject<HTMLDivElement | null>
}) {
  const rendered: ReactNode[] = []
  let lastDay: string | null = null
  msgs.forEach((m, i) => {
    if (m.day !== lastDay) {
      lastDay = m.day
      rendered.push(
        <span
          key={`sep-${i}`}
          className="mx-auto my-1.5 self-center rounded-full bg-g2 px-2.5 py-[3px] text-[11px] text-fg-3"
        >
          {m.day}
        </span>,
      )
    }
    rendered.push(<Bubble key={`m-${i}`} msg={m} />)
  })
  return (
    <div
      ref={containerRef}
      role="log"
      aria-live="polite"
      aria-label="Messages"
      className="flex min-h-0 flex-1 flex-col gap-2 overflow-auto px-4 py-4 sm:px-5"
    >
      {rendered}
      {typing && (
        <span className="inline-flex gap-1 self-start rounded-2xl bg-g3 px-3.5 py-3">
          <TypingDots />
        </span>
      )}
    </div>
  )
}

function Bubble({ msg }: { msg: Message }) {
  const base = 'relative max-w-[min(520px,78%)] whitespace-pre-wrap break-words rounded-2xl px-3 pt-2.5 pb-1.5 text-[13.5px] leading-snug animate-[pop-in_.35s_var(--ease-out-expo)_both]'
  const cls =
    msg.dir === 'in'
      ? `${base} self-start rounded-bl-md bg-g3 text-fg`
      : msg.dir === 'out'
        ? `${base} self-end rounded-br-md bg-accent text-accent-fg`
        : msg.dir === 'note'
          ? `${base} self-end rounded-br-md border border-dashed border-warn/60 bg-warn/15 text-fg`
          : `${base} self-end rounded-br-md bg-[color-mix(in_srgb,var(--ac)_22%,var(--g3))] text-fg`
  return (
    <div className={cls}>
      {msg.who && (
        <div className="mb-0.5 flex items-center gap-1 text-[10.5px] font-semibold tracking-wide text-fg-3 uppercase">
          {msg.dir === 'note' && <Lock className="size-3" />}
          {msg.dir === 'bot' && <Bot className="size-3" />}
          {msg.who}
        </div>
      )}
      <div>{msg.text}</div>
      <div className="mt-0.5 flex items-center justify-end gap-1 text-[10.5px] opacity-70">
        <span>{msg.time}</span>
        {msg.tick && <CheckCheck className="size-3" aria-label="Read" />}
      </div>
    </div>
  )
}

function TypingDots() {
  return (
    <span className="inline-flex items-center gap-1" aria-label="Typing">
      <i className="size-1.5 rounded-full bg-accent animate-[pulse-dot_1.4s_infinite]" />
      <i className="size-1.5 rounded-full bg-accent animate-[pulse-dot_1.4s_infinite_.15s]" />
      <i className="size-1.5 rounded-full bg-accent animate-[pulse-dot_1.4s_infinite_.3s]" />
    </span>
  )
}

/* ============================= Composer ============================== */

function Composer({
  mode, onMode, draft, onDraft, onKeyDown, placeholder, onQuick, onAttach, onSuggest, onSend, textareaRef, shake,
}: {
  mode: Mode
  onMode: (m: Mode) => void
  draft: string
  onDraft: (v: string) => void
  onKeyDown: (e: KeyboardEvent<HTMLTextAreaElement>) => void
  placeholder: string
  onQuick: (text: string) => void
  onAttach: () => void
  onSuggest: () => void
  onSend: () => void
  textareaRef: RefObject<HTMLTextAreaElement | null>
  shake: boolean
}) {
  const sendLabel = mode === 'note' ? 'Save note' : 'Send'
  const hint = mode === 'note' ? 'Only the team sees this note' : 'Enter sends · Shift+Enter adds a line'
  return (
    <div
      className={cn(
        'border-t border-line px-3 pt-2.5 pb-3 transition-colors duration-300 sm:px-3.5',
        mode === 'note' && 'bg-warn/[.08]',
        shake && 'animate-[shake_.3s]',
      )}
    >
      <div className="mb-1.5 flex items-center gap-1">
        <button
          type="button"
          onClick={() => onMode('reply')}
          className={cn(
            'h-8 rounded-[8px] px-2.5 text-xs transition-colors',
            mode === 'reply' ? 'bg-g3 font-medium text-fg' : 'bg-transparent text-fg-2 hover:text-fg',
          )}
        >
          Reply
        </button>
        <button
          type="button"
          onClick={() => onMode('note')}
          className={cn(
            'inline-flex h-8 items-center gap-1 rounded-[8px] px-2.5 text-xs transition-colors',
            mode === 'note' ? 'bg-g3 font-medium text-fg' : 'bg-transparent text-fg-2 hover:text-fg',
          )}
        >
          <Lock className="size-3" /> Internal note
        </button>
        <span className="ml-auto truncate text-[11.5px] text-fg-3">{hint}</span>
      </div>
      <div className="mb-1.5 flex gap-1.5 overflow-x-auto pb-1">
        {QUICK_REPLIES.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => onQuick(t)}
            className="shrink-0 whitespace-nowrap rounded-full border border-line bg-g2 px-3 py-1.5 text-xs text-fg-2 transition-colors hover:bg-g3 hover:text-fg"
          >
            {t}
          </button>
        ))}
      </div>
      <textarea
        ref={textareaRef}
        value={draft}
        onChange={(e) => onDraft(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        aria-label="Message"
        rows={1}
        className="block max-h-[140px] min-h-[44px] w-full resize-none border-0 bg-transparent px-0.5 py-1 text-sm text-fg outline-none placeholder:text-fg-3"
      />
      <div className="mt-1.5 flex items-center gap-1">
        <IconButton size="sm" variant="ghost" label="Attach file" icon={<Paperclip className="size-4" />} onClick={onAttach} />
        <IconButton size="sm" variant="ghost" label="Record audio" icon={<Mic className="size-4" />} onClick={onAttach} />
        <IconButton size="sm" variant="ghost" label="Ask the AI for a suggestion" icon={<Sparkles className="size-4" />} onClick={onSuggest} />
        <span className="flex-1" />
        <Button size="sm" variant="primary" icon={<Send className="size-4" />} onClick={onSend}>
          {sendLabel}
        </Button>
      </div>
    </div>
  )
}

/* ============================ Side panel ============================= */

function SidePanel({
  conv, tab, onTab, onClose, showSide, aiTurns, aiThinking, aiBusy, aiQ, onAiQ, onAiRun, onAiSend,
  onSendToClient, onEditInField, onSaveNote, onCstChange, aiLogRef,
}: {
  conv: Conversation
  tab: SideTab
  onTab: (t: SideTab) => void
  onClose: () => void
  showSide: boolean
  aiTurns: AiTurn[]
  aiThinking: boolean
  aiBusy: boolean
  aiQ: string
  onAiQ: (v: string) => void
  onAiRun: (k: AiKind) => void
  onAiSend: () => void
  onSendToClient: (text: string) => void
  onEditInField: (text: string) => void
  onSaveNote: (text: string) => void
  onCstChange: (v: ContactStatus) => void
  aiLogRef: RefObject<HTMLDivElement | null>
}) {
  return (
    <aside
      aria-label="360° view and AI assistant"
      className={cn(
        'glass min-h-0 flex-col overflow-hidden rounded-card',
        'hidden',
        showSide && 'fixed top-4 right-4 bottom-4 z-40 flex w-[min(360px,calc(100%-32px))] animate-slide-in bg-pop shadow-[0_18px_40px_-12px_rgba(0,0,0,.35)]',
        'min-[1280px]:static min-[1280px]:z-auto min-[1280px]:flex min-[1280px]:w-auto min-[1280px]:animate-none min-[1280px]:bg-transparent min-[1280px]:shadow-none',
      )}
    >
      <div className="flex items-center gap-2 border-b border-line px-3 pt-2.5 min-[1280px]:border-b-0 min-[1280px]:pb-0">
        <SegmentedControl
          aria-label="Choose panel"
          variant="tabs"
          value={tab}
          onChange={onTab}
          options={[
            { value: 'info', label: '360° view' },
            { value: 'ai', label: 'AI assistant' },
          ]}
          className="flex-1"
        />
        <IconButton
          size="sm"
          variant="ghost"
          label="Close panel"
          icon={<X className="size-4" />}
          onClick={onClose}
          className="min-[1280px]:hidden"
        />
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        {tab === 'info' ? (
          <Vision360 conv={conv} onCstChange={onCstChange} />
        ) : (
          <AiAssistant
            conv={conv}
            turns={aiTurns}
            thinking={aiThinking}
            busy={aiBusy}
            q={aiQ}
            onQ={onAiQ}
            onRun={onAiRun}
            onSend={onAiSend}
            onSendToClient={onSendToClient}
            onEditInField={onEditInField}
            onSaveNote={onSaveNote}
            logRef={aiLogRef}
          />
        )}
      </div>
    </aside>
  )
}

function Vision360({ conv, onCstChange }: { conv: Conversation; onCstChange: (v: ContactStatus) => void }) {
  const nav = useNavigate()
  const stageBy = Object.fromEntries(STAGES.map((s) => [s.id, s]))
  const cDeals = DEALS.filter((d) => d.company === conv.company)
  const ap = parseDate(conv.apDate)
  const apMonth = MONTHS_SHORT[ap.getMonth()].toUpperCase()
  const apDay = ap.getDate()
  const apWeekday = WEEKDAYS[ap.getDay()]
  const kpiOpen = conv.openValue ? money(conv.openValue) : '—'
  const kpiLtv = conv.ltv ? money(conv.ltv) : '—'
  return (
    <div className="flex flex-col gap-4 p-3.5 animate-[pop-in_.45s_var(--ease-out-expo)_both]">
      <div className="flex flex-col items-center gap-1.5 pt-1 text-center">
        <Avatar name={conv.name} size="xl" />
        <b className="text-[15px] font-medium">{conv.name}</b>
        <span className="text-xs text-fg-3">{conv.role} · {conv.company}</span>
        <div className="mt-1 flex flex-wrap justify-center gap-1.5">
          {conv.tags.map((t) => (
            <Badge key={t}>{t}</Badge>
          ))}
        </div>
        <div className="mt-1 flex justify-center gap-1.5">
          <IconButton size="sm" label="Call" icon={<Phone className="size-4" />} onClick={() => toast(`Calling ${conv.phone}…`)} />
          <IconButton size="sm" label="Send email" icon={<Mail className="size-4" />} onClick={() => toast(`Email draft to ${conv.email}`)} />
          <IconButton size="sm" label="Schedule" icon={<Calendar className="size-4" />} onClick={() => nav('/calendar')} />
          <IconButton size="sm" label="Open record" icon={<ExternalLink className="size-4" />} onClick={() => nav('/contacts/new')} />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Mini label="Open" value={kpiOpen} />
        <Mini label="Deals" value={String(conv.deals)} />
        <Mini label="LTV" value={kpiLtv} />
        <Mini label="Satisfaction" value={`${conv.csat} / 5`} />
      </div>
      <SbSec title="Contact status">
        <Select
          size="sm"
          aria-label="Contact status"
          value={conv.cst}
          onChange={(v) => onCstChange(v as ContactStatus)}
          options={STATUSES.map((s) => ({ value: s.value, label: s.label, color: s.color, description: `Status: ${s.label.toLowerCase()}` }))}
        />
      </SbSec>
      <SbSec title="Contact">
        <InfoRow label="Phone" value={conv.phone} />
        <InfoRow label="Email" value={conv.email} truncate />
        <InfoRow label="Channel" value={CHANNEL_LABEL[conv.ch]} />
        <InfoRow label="Source" value={conv.origin} />
        <InfoRow label="Owner" value={conv.owner} />
      </SbSec>
      <SbSec
        title="Deals"
        action={
          <button type="button" className="text-xs font-medium text-fg-2 hover:text-fg" onClick={() => nav('/deals')}>
            + New
          </button>
        }
      >
        {cDeals.length === 0 ? (
          <p className="text-xs text-fg-3">No open deals.</p>
        ) : (
          cDeals.map((d) => {
            const stage = stageBy[d.stage]
            return (
              <div key={d.id} className="mb-1.5 flex items-center gap-2 rounded-xl border border-line bg-g2 px-2.5 py-2 text-[12.5px]">
                <span className="size-2 shrink-0 rounded-full" style={{ background: stage?.color ?? '#8FB8F0' }} aria-hidden />
                <span className="min-w-0 flex-1">
                  <b className="block truncate font-medium">{d.title}</b>
                  <span className="text-fg-3">{stage?.title ?? 'Lead'} · {d.prob}%</span>
                </span>
                <b className="font-semibold tabular-nums">{money(d.value)}</b>
              </div>
            )
          })
        )}
      </SbSec>
      <SbSec title="Next meeting">
        <div className="flex items-center gap-2.5 rounded-xl bg-soft p-2.5">
          <span className="grid size-[46px] shrink-0 place-items-center rounded-[10px] bg-accent text-center font-semibold text-accent-fg">
            <span className="text-[10px] leading-none">{apMonth}</span>
            <b className="text-[18px] leading-none">{apDay}</b>
          </span>
          <span className="min-w-0 flex-1">
            <b className="block truncate text-[13px] font-medium text-ink">{conv.apTitle}</b>
            <span className="text-[11.5px] text-ink/75">{apWeekday} at {conv.apTime} · {conv.owner.split(' ')[0]}</span>
          </span>
          <button type="button" onClick={() => nav('/calendar')} className="shrink-0 text-xs font-medium text-ink hover:underline">
            Calendar
          </button>
        </div>
      </SbSec>
      <SbSec title="Timeline">
        <ol className="relative m-0 list-none border-l-2 border-line pl-5">
          {[
            { title: `Message via ${CHANNEL_LABEL[conv.ch]}`, meta: `Today · ${conv.tm}`, mute: false },
            { title: 'Proposal viewed 3 times', meta: 'Yesterday · tracking', mute: false },
            { title: 'Discovery meeting', meta: `Nov 12 · ${conv.owner.split(' ')[0]}`, mute: false },
            { title: `Contact created · ${conv.origin}`, meta: 'Nov 2 · automation', mute: true },
          ].map((t, i) => (
            <li
              key={t.title}
              className="relative mb-3 pb-0.5 animate-[rise_.5s_both] last:mb-0"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <span
                className={cn(
                  'absolute left-[-26px] top-1 size-2.5 rounded-full',
                  t.mute ? 'bg-out' : 'bg-accent shadow-[0_0_0_4px_var(--soft)]',
                )}
                aria-hidden
              />
              <b className="block text-[13px] font-medium">{t.title}</b>
              <span className="block text-[11.5px] text-fg-3">{t.meta}</span>
            </li>
          ))}
        </ol>
      </SbSec>
      <Button block onClick={() => nav('/contacts/new')}>
        Open full record
      </Button>
    </div>
  )
}

function AiAssistant({
  conv, turns, thinking, busy, q, onQ, onRun, onSend, onSendToClient, onEditInField, onSaveNote, logRef,
}: {
  conv: Conversation
  turns: AiTurn[]
  thinking: boolean
  busy: boolean
  q: string
  onQ: (v: string) => void
  onRun: (k: AiKind) => void
  onSend: () => void
  onSendToClient: (text: string) => void
  onEditInField: (text: string) => void
  onSaveNote: (text: string) => void
  logRef: RefObject<HTMLDivElement | null>
}) {
  return (
    <div className="flex h-full flex-col gap-3 p-3.5">
      <div className="flex items-center gap-2">
        <span className="grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-accent to-accent-2 text-accent-fg" aria-hidden>
          <Sparkles className="size-3.5" />
        </span>
        <span className="min-w-0 flex-1">
          <b className="block text-[13.5px] font-medium">AI assistant</b>
          <span className="block truncate text-[11.5px] text-fg-3">Reads this chat and the history of {conv.name.split(' ')[0]}</span>
        </span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {AI_ACTIONS.map((a) => (
          <button
            key={a.id}
            type="button"
            title={a.hint}
            disabled={busy}
            onClick={() => onRun(a.id)}
            className="h-8 rounded-full border border-line bg-g2 px-3 text-xs text-fg-2 transition-colors hover:bg-g3 hover:text-fg disabled:opacity-50"
          >
            {a.label}
          </button>
        ))}
      </div>
      <div ref={logRef} className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-auto">
        {turns.length === 0 && !thinking ? (
          <div className="rounded-xl bg-g2 px-3 py-4 text-center text-[12.5px] text-fg-3">
            <b className="block font-medium text-fg">Start with a quick action</b>
            or ask something like “what objections did she raise?”
          </div>
        ) : null}
        {turns.map((t) => {
          const isA = t.role === 'a'
          const text = isA ? t.text.slice(0, t.n) : t.text
          const done = !isA || t.n >= t.text.length
          return (
            <div
              key={t.id}
              className={cn(
                'rounded-2xl px-3 py-2.5 text-[13px] leading-relaxed whitespace-pre-line animate-[pop-in_.35s_both]',
                isA ? 'self-stretch border border-accent/30 bg-soft text-ink' : 'self-end max-w-[90%] bg-g3 text-fg',
              )}
            >
              {isA && t.label && (
                <div className="mb-1 flex items-center gap-1.5 text-[10.5px] font-semibold tracking-wider text-ink uppercase">
                  <Sparkles className="size-3" />
                  {t.label}
                </div>
              )}
              <span>{text}</span>
              {isA && !done && (
                <span className="ml-0.5 inline-block h-[14px] w-[2px] translate-y-0.5 bg-accent animate-[pulse-dot_.8s_infinite]" aria-hidden />
              )}
              {isA && done && t.kind === 'suggest' && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Button size="sm" variant="primary" icon={<Send className="size-3.5" />} onClick={() => onSendToClient(t.text)}>
                    Send to customer
                  </Button>
                  <Button size="sm" icon={<Pencil className="size-3.5" />} onClick={() => onEditInField(t.text)}>
                    Edit in composer
                  </Button>
                </div>
              )}
              {isA && done && t.kind === 'whisper' && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <Button size="sm" icon={<Lock className="size-3.5" />} onClick={() => onSaveNote(t.text)}>
                    Save as internal note
                  </Button>
                </div>
              )}
            </div>
          )
        })}
        {thinking && (
          <div className="self-stretch rounded-2xl border border-accent/30 bg-soft px-3 py-3">
            <TypingDots />
          </div>
        )}
      </div>
      <div className="flex items-center gap-1.5 rounded-full border border-line bg-g2 pl-3">
        <input
          value={q}
          onChange={(e) => onQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSend()
          }}
          placeholder="Ask the AI about this conversation…"
          aria-label="Ask the AI"
          className="h-10 min-w-0 flex-1 border-0 bg-transparent text-[13px] text-fg outline-none placeholder:text-fg-3"
        />
        <IconButton
          size="sm"
          round
          variant="accent"
          label="Send question"
          icon={<Send className="size-4" />}
          onClick={onSend}
          disabled={!q.trim() || busy}
        />
      </div>
    </div>
  )
}

/* ============================== Helpers ============================== */

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[12px] border border-line bg-g2 px-2.5 py-2">
      <span className="block text-[10.5px] uppercase tracking-wide text-fg-3">{label}</span>
      <b className="block text-[14px] font-semibold tabular-nums">{value}</b>
    </div>
  )
}

function SbSec({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <header className="mb-2 flex items-start justify-between gap-2">
        <h4 className="m-0 text-[10.5px] font-semibold uppercase tracking-wider text-fg-3">{title}</h4>
        {action}
      </header>
      {children}
    </section>
  )
}

function InfoRow({ label, value, truncate }: { label: string; value: string; truncate?: boolean }) {
  return (
    <div className="flex items-center gap-3 border-b border-line py-1.5 text-[12.5px] last:border-0">
      <span className="shrink-0 text-fg-3">{label}</span>
      <b className={cn('ml-auto text-right font-medium', truncate && 'min-w-0 overflow-hidden text-ellipsis whitespace-nowrap')}>{value}</b>
    </div>
  )
}
