import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ArrowLeft, CalendarDays, Check, Trash2, User } from 'lucide-react'
import {
  BRAND_LABEL, BankLogo, Button, CardWallet, Field, GlassCard, Input, cardTitle, isCardNumberValid, isExpiryValid, maskCardNumber, maskExpiry, onlyDigits,
  skinFor, tierLabel, toast, typeLabel, useCardIdentity, type SavedCard,
} from '@/ui'
import { useSession } from '@/app/session'
import { EXAMPLES, sampleNumber } from './mocks'
import { IssuerLine, NumberIcon, issuerLogo } from './issuers'
import { useWallet } from './store'

const schema = z.object({
  number: z.string().refine(isCardNumberValid, 'Check the card number.'),
  name: z.string().trim().min(3, 'Enter the name as shown on the card.'),
  expiry: z.string().refine((v) => isExpiryValid(v), 'Invalid or expired date.'),
})
type CardForm = z.infer<typeof schema>
const BLANK: CardForm = { number: '', name: '', expiry: '' }

/** Wallet: the typed card is identified by its first digits, takes the bank's color and slides into the pocket. */
export default function WalletPage() {
  const { cards, selectedId, add, remove, select } = useWallet()
  const user = useSession((s) => s.user)
  const [openId, setOpenId] = useState<string | null>(null)
  const { register, handleSubmit, setValue, clearErrors, reset, control, formState: { errors } } = useForm<CardForm>({ resolver: zodResolver(schema), mode: 'onTouched', defaultValues: BLANK })
  const form = useWatch({ control }) as CardForm
  const card = useCardIdentity(form.number)
  const open = cards.find((c) => c.id === openId)

  // Types an example digit by digit. Typing or picking another one interrupts it.
  const timers = useRef<number[]>([])
  const stop = () => { timers.current.forEach((id) => window.clearTimeout(id)); timers.current = [] }
  useEffect(() => stop, [])
  const type = (bin: string) => {
    stop()
    clearErrors()
    reset({ ...BLANK, name: user?.name ?? 'Helena Duarte', expiry: '08/30' })
    const digits = sampleNumber(bin)
    let t = 0
    for (let i = 1; i <= digits.length; i++) {
      t += i <= 6 ? 75 : 35
      timers.current.push(window.setTimeout(() => setValue('number', maskCardNumber(digits.slice(0, i))), t))
    }
  }

  const save = (v: CardForm) => {
    stop()
    add({ last4: onlyDigits(v.number).slice(-4), name: v.name.trim(), expiry: v.expiry, identity: card.identity })
    reset(BLANK)
    toast(`${cardTitle(card.identity)} saved to your wallet`)
  }
  const field = (name: keyof CardForm, mask: (v: string) => string = (v) => v) => {
    const r = register(name)
    return { ...r, value: form[name], onChange: (e: React.ChangeEvent<HTMLInputElement>) => { stop(); e.target.value = mask(e.target.value); return r.onChange(e) } }
  }

  return (
    <div className="contents" onKeyDown={(e) => { if (e.key === 'Escape') setOpenId(null) }}>
      <header>
        <p className="text-[12.5px] text-fg-3">Glass design system</p>
        <h1 className="my-1 text-2xl font-medium tracking-tight sm:text-[32px]">Wallet</h1>
        <p className="max-w-xl text-[13px] text-fg-2">Type a card: the first digits reveal the network, bank and tier.</p>
      </header>

      <div className="grid items-start gap-3.5 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
        <GlassCard as="section" className="overflow-clip rounded-shell animate-rise sm:p-6">
          <CardWallet
            cards={cards}
            openId={openId}
            onOpenChange={setOpenId}
            selectedId={selectedId}
            draft={{ ...form, identity: card.identity }}
            logoFor={issuerLogo}
          />
        </GlassCard>

        <GlassCard as="section" className="rounded-shell animate-rise sm:p-6">
          {open ? (
            <Details
              key={open.id}
              card={open}
              inUse={open.id === selectedId}
              onUse={() => { select(open.id); toast(`${cardTitle(open.identity)} is now the card in use`) }}
              onBack={() => setOpenId(null)}
              onRemove={() => { setOpenId(null); remove(open.id); toast('Card removed') }}
            />
          ) : (
            <form noValidate onSubmit={(e) => { void handleSubmit(save)(e) }} aria-labelledby="add-title" className="animate-rise">
              <h2 id="add-title" className="m-0 text-lg font-medium">Add card</h2>
              <p className="mt-0.5 mb-4 text-xs text-fg-3">Demo: do not use a real card. Only the last 4 digits are kept.</p>
              <Field label="Card number" error={errors.number?.message} className="mb-0">
                <Input {...field('number', maskCardNumber)} inputMode="numeric" autoComplete="cc-number" placeholder="0000 0000 0000 0000" icon={<NumberIcon issuer={card.identity.issuer} />} className="pl-10 tabular-nums" />
              </Field>
              <IssuerLine card={card} className="mb-3" />
              <div className="grid gap-x-3 sm:grid-cols-[1fr_130px]">
                <Field label="Name on card" error={errors.name?.message}>
                  <Input {...field('name')} autoComplete="cc-name" placeholder="As printed on the card" icon={<User className="size-4" />} />
                </Field>
                <Field label="Expiry" error={errors.expiry?.message}>
                  <Input {...field('expiry', maskExpiry)} inputMode="numeric" autoComplete="cc-exp" placeholder="MM/YY" icon={<CalendarDays className="size-4" />} className="tabular-nums" />
                </Field>
              </div>
              <div className="flex gap-2">
                <Button type="submit" variant="primary" className="flex-1">Save to wallet</Button>
                <Button onClick={() => { stop(); reset(BLANK) }}>Clear</Button>
              </div>
              <p id="examples" className="mt-5 mb-2 text-xs text-fg-2">Try an example</p>
              <div role="group" aria-labelledby="examples" className="flex flex-wrap gap-1.5">
                {EXAMPLES.map((e) => <Button key={e.bin} size="sm" className="rounded-full max-md:min-h-11" onClick={() => type(e.bin)}>{e.label}</Button>)}
              </div>
            </form>
          )}
        </GlassCard>
      </div>
    </div>
  )
}

function Details({ card, inUse, onUse, onBack, onRemove }: { card: SavedCard; inUse: boolean; onUse: () => void; onBack: () => void; onRemove: () => void }) {
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => title.current?.focus({ preventScroll: true }), [])
  const c = card.identity
  const rows: [string, ReactNode][] = [
    ...(c.issuer ? ([['Bank', <><BankLogo size="xs" src={issuerLogo(c.issuer)} name={c.issuer.name} />{c.issuer.name}</>]] as [string, ReactNode][]) : []),
    ['Network', c.brand ? BRAND_LABEL[c.brand] : 'Not identified'],
    ['Tier', tierLabel(c) || 'Not available'],
    ['Type', typeLabel(c) || 'Not available'],
    ['Cardholder', card.name],
    ['Expiry', card.expiry],
  ]
  return (
    <div className="animate-rise">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 ref={title} tabIndex={-1} className="m-0 text-lg font-medium outline-none">{cardTitle(c)} {tierLabel(c)}</h2>
          <p className="mt-0.5 flex items-center gap-2 text-xs text-fg-3">
            <span aria-hidden className="size-2.5 rounded-full" style={{ background: skinFor({ ...c, level: 0 }).from }} />ending in {card.last4}
          </p>
        </div>
        <Button size="sm" variant="ghost" icon={<ArrowLeft className="size-4" />} onClick={onBack}>Back</Button>
      </div>
      <dl className="mb-4 text-[13px]">
        {rows.map(([label, value]) => (
          <div key={label} className="flex min-h-11 items-center justify-between gap-3 border-b border-line">
            <dt className="text-fg-3">{label}</dt>
            <dd className="m-0 flex min-w-0 items-center gap-2 text-right font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="flex flex-wrap gap-2">
        <Button variant={inUse ? 'secondary' : 'primary'} aria-pressed={inUse} className="flex-1" icon={inUse ? <Check className="size-4 animate-pop-in" /> : undefined} onClick={() => { if (!inUse) onUse() }}>{inUse ? 'Card in use' : 'Use this card'}</Button>
        <Button icon={<Trash2 className="size-4" />} onClick={onRemove}>Remove</Button>
      </div>
    </div>
  )
}
