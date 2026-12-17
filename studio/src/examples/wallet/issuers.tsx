import { useState } from 'react'
import { CreditCard } from 'lucide-react'
import { BankLogo, Select, cn, hasIssuerSkin, isIdentified, tierLabel, typeLabel, type CardIssuer, type useCardIdentity } from '@/ui'

/** Address of the issuing bank's logo. The template ships without logos: return yours here, e.g. `/banks/${issuer.id}.svg`. */
export function issuerLogo(issuer: CardIssuer): string | null {
  void issuer
  return null
}

/** Number field icon: becomes the bank logo once it is identified. */
export function NumberIcon({ issuer }: { issuer: CardIssuer | null }) {
  if (!issuer) return <CreditCard className="size-4" />
  return <span key={issuer.id} className="-ml-1 flex animate-pop-in"><BankLogo size="xs" src={issuerLogo(issuer)} name={issuer.name} /></span>
}

/** Line below the number: what was identified and the manual bank correction. */
export function IssuerLine({ card, className }: { card: ReturnType<typeof useCardIdentity>; className?: string }) {
  const { identity, ready, issuers, corrected, correctIssuer } = card
  const [editing, setEditing] = useState(false)
  const open = ready && editing
  const text = !ready
    ? 'The bank shows up from the 6th digit.'
    : identity.issuer
      ? [identity.issuer.name, tierLabel(identity), typeLabel(identity)].filter(Boolean).join(' · ')
      : isIdentified(identity) ? "We can't tell this card's bank." : 'These first digits are not in our base.'
  const options = issuers.filter((i) => hasIssuerSkin(i.id)).sort((a, b) => a.name.localeCompare(b.name, 'pt'))
    .map((i) => ({ value: i.id, label: i.name, icon: <BankLogo size="xs" src={issuerLogo(i)} name={i.name} /> }))

  return (
    <div className={className}>
      <div className="flex min-h-11 items-center justify-between gap-2 text-[12px] md:min-h-7">
        <span role="status" key={text} className={cn('min-w-0 animate-rise', identity.issuer ? 'font-medium text-fg' : 'text-fg-3')}>{text}</span>
        {ready && (
          <button type="button" aria-expanded={open} onClick={() => { if (corrected) correctIssuer(null); setEditing(!corrected && !open) }} className="min-h-11 shrink-0 rounded-md px-1.5 text-ink hover:underline md:min-h-7">
            {corrected ? 'Undo change' : open ? 'Close' : identity.issuer ? 'Not this bank?' : 'Choose bank'}
          </button>
        )}
      </div>
      {open && (
        <div className="mt-1 animate-rise">
          <Select searchable size="sm" aria-label="Card issuer" searchPlaceholder="Search bank…" placeholder="Choose the bank" options={options} value={identity.issuer?.id ?? ''} onChange={(id) => { correctIssuer(issuers.find((i) => i.id === id) ?? null); setEditing(false) }} />
        </div>
      )}
    </div>
  )
}
