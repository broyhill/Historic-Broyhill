import { useEffect, useRef, useState, type FocusEvent, type ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useNavigate, useSearchParams } from 'react-router'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, ArrowRight, Bot, CalendarDays, Layers, Lock, MessageSquare, Minus, Plus, RotateCcw, ShieldCheck, Sparkles, Tag, Timer, TriangleAlert, User, WandSparkles } from 'lucide-react'
import {
  Badge, Button, Field, GlassCard, IconButton, Input, PaymentCard, Spinner, StepPill, Switch, TypeLine, cn, cvvLength, detectBrand,
  isCardNumberValid, isExpiryValid, maskCardNumber, maskExpiry, onlyDigits, skinFor, isIdentified, toast, useCardIdentity,
  type CardField, type CardFinish,
} from '@/ui'
import { useSession } from '@/app/session'
import { currentTenant, useTheme } from '@/app/theme'
import { IssuerLine, NumberIcon, issuerLogo } from '../wallet/issuers'
import { useWallet } from '../wallet/store'
import { COUPON, TEST_CARD, charge, orderFor, planFrom, type OrderItem } from './mocks'

const schema = z
  .object({
    name: z.string().trim().min(3, 'Enter the name as shown on the card.'),
    number: z.string().refine(isCardNumberValid, 'Check the card number.'),
    expiry: z.string().refine((v) => isExpiryValid(v), 'Invalid or expired date.'),
    cvv: z.string(),
  })
  .refine((v) => v.cvv.length === cvvLength(detectBrand(v.number)), { path: ['cvv'], error: 'Incomplete code.' })
type CardForm = z.infer<typeof schema>

/** press: button confirms the tap · processing: card in the center · success: approved */
type Phase = 'form' | 'press' | 'processing' | 'success'
/** Measurements of the card's flight to the center of the stage. */
type Flight = { from: number; to: number; dx: number; dy: number; scale: number; statusTop: number }

const SESSION_SECONDS = 15 * 60
const STEPS = ['Plan', 'Team', 'Payment', 'Done']
const STAGES = ['Talking to the bank…', 'Checking 3-D Secure…', 'Confirming payment…']
const MESSAGES = ['Card details are encrypted end to end', 'Cancel anytime, no fees', 'The invoice arrives by email within 1 business day']
const TITLES: Record<Phase, string> = { form: 'Complete your subscription', press: 'Complete your subscription', processing: 'Securing your payment', success: 'All set!' }
/** auto: color of the identified bank; without a bank, the workspace color. */
const FINISHES: { id: CardFinish | 'auto'; label: string }[] = [
  { id: 'auto', label: 'Automatic' },
  { id: 'copper', label: 'Copper' },
  { id: 'graphite', label: 'Graphite' },
  { id: 'sapphire', label: 'Sapphire' },
  { id: 'plum', label: 'Plum' },
]
const ITEM_ICON: Record<OrderItem['id'], ReactNode> = { plan: <Layers />, agent: <Bot />, messages: <MessageSquare /> }

const brl = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

/**
 * Subscription checkout. The card mirrors the form, flips on the CVV and, on payment,
 * the panels dissolve while it flies to the center and turns green when approved.
 */
export default function CheckoutPage() {
  const nav = useNavigate()
  const [params] = useSearchParams()
  const user = useSession((s) => s.user)
  const tenant = currentTenant(useTheme((s) => s.tenant))

  const [items, setItems] = useState(() => orderFor(planFrom(params.get('plan'))))
  const [discount, setDiscount] = useState(0)
  const [finish, setFinish] = useState<CardFinish | 'auto'>('auto')
  const [focused, setFocused] = useState<CardField | null>(null)
  const [showBack, setShowBack] = useState(false)
  const [save, setSave] = useState(true)
  const [filling, setFilling] = useState(false)
  const [phase, setPhase] = useState<Phase>('form')
  const [flight, setFlight] = useState<Flight | null>(null)
  const [stage, setStage] = useState(0)
  const [receipt, setReceipt] = useState('')
  const [declined, setDeclined] = useState(false)
  const [left, setLeft] = useState(SESSION_SECONDS)

  const stageRef = useRef<HTMLElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const slotRef = useRef<HTMLDivElement>(null)
  const statusRef = useRef<HTMLHeadingElement>(null)
  const timers = useRef<number[]>([])
  const alive = useRef(true)

  const { register, handleSubmit, setValue, clearErrors, reset, control, formState: { errors } } = useForm<CardForm>({
    resolver: zodResolver(schema),
    mode: 'onTouched',
    defaultValues: { name: '', number: '', expiry: '', cvv: '' },
  })
  const card = useWatch({ control }) as CardForm
  const brand = detectBrand(card.number)
  const found = useCardIdentity(card.number)
  const identified = isIdentified(found.identity)
  const skin = skinFor(found.identity)
  const addToWallet = useWallet((s) => s.add)

  const away = phase === 'processing' || phase === 'success'
  const expired = left === 0
  const subtotal = items.reduce((a, i) => a + i.price * i.qty, 0)
  const off = subtotal * discount
  const total = subtotal - off

  const later = (ms: number, fn: () => void) => { timers.current.push(window.setTimeout(fn, ms)) }
  const stopTimers = () => { timers.current.forEach((id) => window.clearTimeout(id)); timers.current = [] }

  useEffect(() => {
    alive.current = true
    return () => { alive.current = false; timers.current.forEach((id) => window.clearTimeout(id)) }
  }, [])

  useEffect(() => {
    if (phase !== 'form' || expired) return
    const id = window.setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000)
    return () => window.clearInterval(id)
  }, [phase, expired])

  // The window was resized with the card in the center: measure again.
  useEffect(() => {
    if (!away) return
    const onResize = () => setFlight(measure(bodyRef.current, slotRef.current))
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [away])

  useEffect(() => { if (phase === 'success') statusRef.current?.focus({ preventScroll: true }) }, [phase])

  /** Types a test card field by field, with the card following along. */
  const autofill = () => {
    stopTimers()
    clearErrors()
    setDeclined(false)
    setShowBack(false)
    setFilling(true)
    reset({ name: '', number: '', expiry: '', cvv: '' })
    let t = 0
    const type = (field: CardField, text: string, speed: number, settle = 160) => {
      later(t, () => setFocused(field))
      t += settle
      for (let i = 1; i <= text.length; i++) { later(t, () => setValue(field, text.slice(0, i))); t += speed }
      t += 160
    }
    type('name', user?.name ?? 'Helena Duarte', 35)
    type('number', TEST_CARD.number, 42)
    type('expiry', TEST_CARD.expiry, 70)
    type('cvv', TEST_CARD.cvv, 150, 650)
    later(t + 450, () => { setFocused(null); setFilling(false) })
  }

  const pay = async (data: CardForm) => {
    if (phase !== 'form') return
    setFlight(measure(bodyRef.current, slotRef.current))
    setFocused(null)
    setShowBack(false)
    setDeclined(false)
    setStage(0)
    setPhase('press')
    later(380, () => {
      setPhase('processing')
      const el = stageRef.current
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
    STAGES.forEach((_, i) => later(380 + i * 850, () => setStage(i)))
    const result = await charge(data.number)
    if (!alive.current) return
    if (result.ok) {
      if (save) addToWallet({ last4: onlyDigits(data.number).slice(-4), name: data.name.trim(), expiry: data.expiry, identity: found.identity })
      setReceipt(result.receipt)
      setPhase('success')
    } else { setDeclined(true); setPhase('form') }
  }

  const restart = () => {
    stopTimers()
    reset({ name: '', number: '', expiry: '', cvv: '' })
    setLeft(SESSION_SECONDS)
    setPhase('form')
  }

  const field = (name: CardField, mask?: (v: string) => string) => {
    const r = register(name)
    return {
      ...r,
      readOnly: filling,
      value: card[name],
      onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
        if (mask) e.target.value = mask(e.target.value)
        setDeclined(false)
        return r.onChange(e)
      },
      onFocus: () => { if (!filling) { setShowBack(false); setFocused(name) } },
      onBlur: (e: FocusEvent<HTMLInputElement>) => { if (!filling) setFocused(null); return r.onBlur(e) },
    }
  }
  // During autofill the focus is simulated: the current field lights up as if it were focused.
  const lit = (name: CardField) => filling && focused === name && 'border-accent shadow-[0_0_0_4px_var(--soft)]'

  const dissolve = (delay = 0) => ({
    inert: phase !== 'form',
    style: { transitionDelay: away ? `${delay}ms` : '0ms' },
    cls: cn('transition-[opacity,filter,transform] duration-500 ease-[var(--ease-in-out)]', away && 'scale-[.96] opacity-0 blur-[14px]'),
  })
  const formFx = dissolve(0)
  const sumFx = dissolve(70)

  return (
    <div className="flex flex-col gap-3.5">
      <div className="glass flex items-center gap-3 rounded-2xl py-2 pr-2 pl-3.5 text-[12.5px] text-fg-2 animate-rise">
        <Sparkles className="size-4 shrink-0 text-ink" aria-hidden />
        <TypeLine messages={MESSAGES} className="flex-1" />
        {phase === 'success' ? (
          <Badge key="paid" tone="success" className="animate-pop-in">✓ Paid</Badge>
        ) : expired ? (
          <Button size="sm" onClick={() => setLeft(SESSION_SECONDS)}>Renew session</Button>
        ) : (
          <Badge className="tabular-nums"><Timer className="size-3.5" aria-hidden /><span className="sr-only">Session expires in </span>{clock(left)}</Badge>
        )}
      </div>

      <GlassCard as="section" padding="none" ref={stageRef} className="overflow-clip rounded-shell p-4 animate-rise sm:p-6">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="m-0 text-2xl leading-tight font-medium tracking-tight sm:text-[32px]"><Words key={TITLES[phase]} text={TITLES[phase]} /></h1>
            <p className="mt-1 text-[12.5px] text-fg-3">{tenant.name} · {items.length} items · billed monthly</p>
          </div>
          <Button size="sm" variant="ghost" className="max-sm:-ml-3" disabled={phase === 'press' || phase === 'processing'} icon={<ArrowLeft className="size-4" />} onClick={() => nav('/settings?section=billing')}>Back to billing</Button>
        </div>

        <div
          ref={bodyRef}
          className="@container relative transition-[height] duration-700 ease-[var(--ease-in-out)]"
          style={phase === 'form' || !flight ? undefined : { height: phase === 'press' ? flight.from : flight.to }}
        >
          <div className="grid gap-4 @2xl:grid-cols-2 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,.95fr)]">
            {/* Card */}
            <div className="flex flex-col items-center justify-center gap-5 py-2 @2xl:col-span-2 @4xl:col-span-1">
              <div {...pick(formFx)} className={cn('flex w-full max-w-[340px] items-center justify-between gap-3 rounded-full border border-line bg-g2 py-1 pr-1 pl-4', formFx.cls)}>
                <span className="text-xs text-fg-2" id="finish-label">Finish</span>
                <div role="radiogroup" aria-labelledby="finish-label" className="flex">
                  {FINISHES.map((f) => (
                    <button key={f.id} type="button" role="radio" aria-checked={finish === f.id} aria-label={f.label} title={f.label} onClick={() => setFinish(f.id)} className="grid size-11 place-items-center rounded-full md:size-8">
                      <span data-finish={f.id === 'auto' ? 'accent' : f.id} style={f.id === 'auto' && identified ? { background: `linear-gradient(135deg, ${skin.from}, ${skin.to})` } : undefined} className={cn('pc-swatch size-5 rounded-full ring-offset-2 ring-offset-[var(--bg)] transition-[transform,box-shadow] duration-300 ease-[var(--ease-spring)]', finish === f.id ? 'scale-90 ring-2 ring-fg' : 'hover:scale-110')} />
                    </button>
                  ))}
                </div>
              </div>

              <div
                ref={slotRef}
                className="relative z-10 w-[92%] max-w-[340px] transition-transform duration-[850ms] ease-[var(--ease-out-expo)]"
                style={away && flight ? { transform: `translate(${flight.dx}px, ${flight.dy}px) scale(${flight.scale})` } : undefined}
              >
                <PaymentCard
                  {...card}
                  tag={tenant.name}
                  finish={finish === 'auto' ? undefined : finish}
                  identity={found.identity}
                  logo={found.identity.issuer && issuerLogo(found.identity.issuer)}
                  focused={focused}
                  flipped={focused === 'cvv' || showBack}
                  state={phase === 'processing' ? 'processing' : phase === 'success' ? 'success' : declined ? 'error' : 'idle'}
                />
              </div>

              <div {...pick(formFx)} className={cn('flex flex-wrap items-center justify-center gap-2', formFx.cls)}>
                <Button size="sm" className="rounded-full" icon={<RotateCcw className="size-3.5" />} aria-pressed={showBack} onClick={() => setShowBack((b) => !b)}>{showBack ? 'Show front' : 'Show back'}</Button>
                <Badge className="h-8"><ShieldCheck className="size-3.5 text-ink" aria-hidden />3-D Secure</Badge>
              </div>
            </div>

            {/* Payment details */}
            <form noValidate onSubmit={(e) => { void handleSubmit(pay)(e) }} aria-labelledby="pay-title" {...pick(formFx)} className={cn('flex flex-col rounded-card border border-line bg-g2 p-4', formFx.cls)}>
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <h2 id="pay-title" className="m-0 text-[14.5px] font-medium">Payment details</h2>
                  <p className="mt-0.5 text-xs text-fg-3">Demo: do not use a real card.</p>
                </div>
                <Button size="sm" loading={filling} icon={<WandSparkles className="size-3.5" />} onClick={autofill}>Autofill</Button>
              </div>

              {declined && (
                <p role="alert" className="mb-3 flex items-start gap-2 rounded-control bg-bad/15 p-3 text-[12.5px] text-bad animate-rise">
                  <TriangleAlert className="mt-px size-4 shrink-0" aria-hidden />The bank declined the payment. You were not charged: check the details or use another card.
                </p>
              )}

              <Field label="Name on card" error={errors.name?.message}>
                <Input {...field('name')} autoComplete="cc-name" placeholder="As printed on the card" icon={<User className="size-4" />} className={cn(lit('name'))} />
              </Field>
              <Field label="Card number" error={errors.number?.message} className="mb-0">
                <Input {...field('number', maskCardNumber)} inputMode="numeric" autoComplete="cc-number" placeholder="0000 0000 0000 0000" icon={<NumberIcon issuer={found.identity.issuer} />} className={cn('pl-10 tabular-nums', lit('number'))} />
              </Field>
              <IssuerLine card={found} className="mb-2" />
              <div className="grid grid-cols-2 gap-3">
                <Field label="Expiry" error={errors.expiry?.message}>
                  <Input {...field('expiry', maskExpiry)} inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" icon={<CalendarDays className="size-4" />} className={cn('tabular-nums', lit('expiry'))} />
                </Field>
                <Field label="CVV" error={errors.cvv?.message}>
                  <Input {...field('cvv', (v) => onlyDigits(v).slice(0, cvvLength(brand)))} type="password" inputMode="numeric" autoComplete="cc-csc" placeholder={'•'.repeat(cvvLength(brand))} icon={<Lock className="size-4" />} className={cn(lit('cvv'))} />
                </Field>
              </div>
              <div className="mb-4 flex items-center gap-3">
                <Switch id="save-card" checked={save} onCheckedChange={setSave} />
                <label htmlFor="save-card" className="text-[12.5px] text-fg-2">Save for future invoices</label>
              </div>

              <Button type="submit" variant="primary" size="lg" block disabled={filling || expired} className="group relative mt-auto overflow-hidden rounded-full pr-1.5 pl-5">
                <span aria-hidden className={cn('absolute inset-y-0 left-0 w-1/2 -translate-x-full bg-linear-to-r from-transparent via-white/45 to-transparent', phase === 'press' && 'translate-x-[200%] transition-transform duration-[380ms] ease-out')} />
                <Lock className="size-4" aria-hidden />
                <span className="flex-1 tabular-nums">Pay {brl(total)}</span>
                <span aria-hidden className={cn('grid size-9 place-items-center rounded-full bg-accent-fg text-accent transition-transform duration-300 ease-[var(--ease-spring)] group-hover:scale-105', phase === 'press' && 'scale-90')}>
                  <ArrowRight className={cn('size-4 transition-transform duration-300 group-hover:translate-x-0.5', phase === 'press' && 'translate-x-6')} />
                </span>
              </Button>
            </form>

            {/* Summary */}
            <section aria-labelledby="sum-title" {...pick(sumFx)} className={cn('flex flex-col rounded-card border border-line bg-g2 p-4', sumFx.cls)}>
              <h2 id="sum-title" className="m-0 mb-3 text-[14.5px] font-medium">Order summary</h2>
              <ul className="grid gap-3">
                {items.map((it) => (
                  <li key={it.id} className="flex items-center gap-2.5">
                    <span className="grid size-10 shrink-0 place-items-center rounded-control bg-soft text-ink [&>svg]:size-[18px]" aria-hidden>{ITEM_ICON[it.id]}</span>
                    <div className="min-w-0 flex-1">
                      <b className="block truncate text-[13px] font-medium">{it.name}</b>
                      <span className="block truncate text-[11.5px] text-fg-3">{brl(it.price)} {it.detail}</span>
                    </div>
                    <Quantity item={it} onChange={(qty) => setItems((all) => all.map((x) => (x.id === it.id ? { ...x, qty } : x)))} />
                  </li>
                ))}
              </ul>
              <Coupon applied={discount > 0} onApply={() => setDiscount(COUPON.rate)} />
              <dl className="grid gap-1.5 text-[12.5px] text-fg-2 [&>div]:flex [&>div]:justify-between [&_dd]:tabular-nums">
                <div><dt>Subtotal</dt><dd>{brl(subtotal)}</dd></div>
                {discount > 0 && <div className="text-ink animate-rise"><dt>Coupon {COUPON.code}</dt><dd>−{brl(off)}</dd></div>}
                <div><dt>Onboarding</dt><dd><Badge tone="success">Free</Badge></dd></div>
              </dl>
              <div className="mt-auto flex items-baseline justify-between border-t border-line pt-3 max-@2xl:mt-3">
                <span className="text-[13px] font-medium">Monthly total</span>
                <b key={total} className="text-xl font-medium tabular-nums animate-rise">{brl(total)}</b>
              </div>
            </section>
          </div>

          {/* Payment status, below the card */}
          <div role="status" className={cn('absolute inset-x-0 flex flex-col items-center text-center', !away && 'pointer-events-none')} style={{ top: flight?.statusTop ?? 0 }}>
            {phase === 'processing' && (
              <div className="flex flex-col items-center animate-rise [animation-delay:.2s]">
                <Spinner />
                <h2 className="mt-3 mb-0 text-[17px] font-medium">Processing payment</h2>
                <p key={stage} className="mt-1 text-[12.5px] text-fg-2 animate-rise">{STAGES[stage]}</p>
                <span aria-hidden className="mt-4 h-1 w-44 overflow-hidden rounded-full bg-g3">
                  <i className="block h-full origin-left rounded-full bg-accent [animation:grow-x_2.3s_cubic-bezier(.4,.1,.3,1)_both]" />
                </span>
              </div>
            )}
            {phase === 'success' && (
              <div className="stagger flex w-full flex-col items-center">
                <svg viewBox="0 0 48 48" className="size-11 text-ink" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <circle cx="24" cy="24" r="21" pathLength={40} className="origin-center -rotate-90 [stroke-dasharray:40] [animation:draw_.6s_cubic-bezier(.65,0,.35,1)_both]" />
                  <path d="m15 24.5 6.5 6.5L33.5 18" pathLength={24} className="[stroke-dasharray:24] [animation:wz-check_.4s_.5s_cubic-bezier(.65,0,.35,1)_both]" />
                </svg>
                <h2 ref={statusRef} tabIndex={-1} className="mt-3 mb-0 text-[19px] font-medium outline-none">Payment approved</h2>
                <p className="mt-1 text-[12.5px] text-fg-2"><b className="font-medium text-ink">{brl(total)}</b> on the card ending in {onlyDigits(card.number).slice(-4)} · receipt {receipt}</p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <Button variant="primary" onClick={() => nav('/settings?section=billing')}>View invoices</Button>
                  {save && <Button onClick={() => nav('/wallet')}>View in wallet</Button>}
                  <Button icon={<RotateCcw className="size-4" />} onClick={restart}>Replay animation</Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </GlassCard>

      <div className="flex justify-center"><StepPill aria-label="Subscription steps" steps={STEPS} current={phase === 'success' ? 3 : 2} /></div>
    </div>
  )
}

const pick = ({ inert, style }: { inert: boolean; style: React.CSSProperties }) => ({ inert, style })

/** Works out how far the card moves and grows to stop in the center, with the status right below. Ignores running transforms. */
function measure(body: HTMLElement | null, slot: HTMLElement | null): Flight | null {
  const grid = body?.firstElementChild as HTMLElement | null
  if (!body || !slot || !grid) return null
  const STATUS = 216
  const w = slot.offsetWidth
  const h = slot.offsetHeight
  const scale = Math.min(1.12, body.clientWidth / w)
  const from = grid.offsetHeight
  const to = Math.max(h * scale + STATUS + 24, Math.min(from, 520))
  const top = (to - h * scale - STATUS) / 2
  return {
    from, to, scale,
    dx: body.clientWidth / 2 - (slot.offsetLeft + w / 2),
    dy: top + (h * scale) / 2 - (slot.offsetTop + h / 2),
    statusTop: top + h * scale + 28,
  }
}

/** Title that comes in word by word, out of a blur. */
function Words({ text }: { text: string }) {
  return text.split(' ').map((w, i) => (
    <span key={i}><span className="inline-block animate-rise" style={{ animationDelay: `${i * 90}ms` }}>{w}</span>{' '}</span>
  ))
}

function Quantity({ item, onChange }: { item: OrderItem; onChange: (qty: number) => void }) {
  return (
    <div className="flex shrink-0 items-center rounded-full border border-line bg-g2" role="group" aria-label={`${item.name} quantity`}>
      <IconButton label={`Decrease ${item.name}`} size="sm" variant="ghost" round icon={<Minus className="size-3.5" />} disabled={item.qty <= 1} className="disabled:opacity-45" onClick={() => onChange(item.qty - 1)} />
      <span aria-live="polite" className="w-5 text-center text-[12.5px] tabular-nums">{item.qty}</span>
      <IconButton label={`Increase ${item.name}`} size="sm" variant="ghost" round icon={<Plus className="size-3.5" />} onClick={() => onChange(item.qty + 1)} />
    </div>
  )
}

function Coupon({ applied, onApply }: { applied: boolean; onApply: () => void }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const apply = () => {
    if (code.trim().toUpperCase() !== COUPON.code) { setError('Coupon not found.'); return }
    setError('')
    onApply()
    toast('Coupon applied: 10% off')
  }
  return (
    <form className="my-4 flex items-start gap-2" onSubmit={(e) => { e.preventDefault(); apply() }}>
      <Field label={<span className="sr-only">Coupon</span>} error={error} className="mb-0 flex-1 gap-0">
        <Input value={code} disabled={applied} onChange={(e) => { setCode(e.target.value); setError('') }} placeholder={`Coupon (try ${COUPON.code})`} icon={<Tag className="size-4" />} />
      </Field>
      <Button type="submit" disabled={applied || !code.trim()}>{applied ? 'Applied' : 'Apply'}</Button>
    </form>
  )
}
