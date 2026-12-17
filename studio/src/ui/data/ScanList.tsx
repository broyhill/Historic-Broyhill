import type { ReactNode } from 'react'
import { Check } from 'lucide-react'
import { cn } from '../lib/cn'
import { useCountUp } from '../lib/useCountUp'
import { useSequence } from '../lib/useSequence'

export type ScanItem = { label: string; count: number; icon: ReactNode }

const fmtDefault = (n: number) =>
  n >= 1e6 ? `${(n / 1e6).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}M records` : `${Math.round(n).toLocaleString('en-US')} records`

const STEP = 900

/**
 * Inventory that scans a list: the active row gets a passing glow, a spinning ring
 * and a number counting from zero; when done it gets a check and the next one starts.
 * At the end, the summary at the top counts the total and shows the next action.
 */
export function ScanList({ items, totalLabel, totalHint, action, format = fmtDefault, enabled = true, run }: {
  items: ScanItem[]
  /** Builds the total text, e.g. (n) => `${n}M records found`. */
  totalLabel: (total: number) => ReactNode
  totalHint?: ReactNode
  action?: ReactNode
  format?: (n: number) => string
  enabled?: boolean
  run?: unknown
}) {
  const n = useSequence(items.length, { every: STEP, delay: 500, enabled, run })
  const done = n >= items.length
  const sum = items.reduce((a, b) => a + b.count, 0)
  const total = useCountUp(done ? sum : 0, 1100, `${String(run)}-${done}`)
  return (
    <div className="grid gap-2" aria-live="polite">
      <div className={cn('relative flex items-center gap-2.5 overflow-hidden rounded-full border px-2.5 py-1.5 transition-[background-color,border-color,box-shadow] duration-700', done ? 'border-accent/45 bg-soft shadow-[0_0_24px_-6px_var(--ac)]' : 'border-line bg-g2')}>
        <Tick state={done ? 'done' : enabled ? 'busy' : 'idle'} />
        <span className="min-w-0 flex-1">
          <b className="block truncate text-[12.5px] font-medium">{done ? totalLabel(total) : `Scanning ${Math.min(n + 1, items.length)} of ${items.length} objects…`}</b>
          <span className="block truncate text-[11px] text-fg-3">{done ? totalHint : 'Read-only, nothing is changed'}</span>
        </span>
        {done && action && <span className="animate-pop-in">{action}</span>}
      </div>
      {items.map((it, i) => (
        <Row key={it.label} item={it} state={i < n ? 'done' : i === n && enabled ? 'busy' : 'idle'} format={format} run={run} />
      ))}
    </div>
  )
}

function Row({ item, state, format, run }: { item: ScanItem; state: 'idle' | 'busy' | 'done'; format: (n: number) => string; run?: unknown }) {
  const v = useCountUp(state === 'idle' ? 0 : item.count, STEP - 80, `${String(run)}-${state === 'idle'}`)
  return (
    <div className={cn('relative flex items-center gap-2.5 overflow-hidden rounded-full border px-2.5 py-1.5 transition-[opacity,background-color,border-color] duration-500', state === 'idle' ? 'border-line opacity-40' : state === 'busy' ? 'border-out bg-g3' : 'border-line bg-g2')}>
      {state === 'busy' && <span aria-hidden className="pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[color-mix(in_srgb,var(--ac)_22%,transparent)] to-transparent [animation:scan-sweep_.9s_linear_infinite]" />}
      <span className={cn('relative grid size-7 shrink-0 place-items-center rounded-full transition-colors duration-500 [&>svg]:size-3.5', state === 'done' ? 'bg-soft text-ink' : 'bg-g3 text-fg-2')} aria-hidden>{item.icon}</span>
      <span className="relative min-w-0 flex-1">
        <b className="block truncate text-[12.5px] font-medium">{item.label}</b>
        <span className="block truncate text-[11px] text-fg-3 tabular-nums">{state === 'idle' ? 'Waiting' : format(v)}</span>
      </span>
      <Tick state={state} />
    </div>
  )
}

function Tick({ state }: { state: 'idle' | 'busy' | 'done' }) {
  if (state === 'busy') return <span className="size-5 shrink-0 animate-spin rounded-full border-2 border-accent border-r-transparent" aria-label="Counting" />
  return (
    <span className={cn('grid size-5 shrink-0 place-items-center rounded-full transition-[background-color,transform] duration-500', state === 'done' ? 'scale-100 bg-accent text-accent-fg [animation:pop-in_.35s_var(--ease-out-expo)]' : 'scale-90 bg-g3 text-transparent')} aria-hidden>
      <Check className="size-3" strokeWidth={3} />
    </span>
  )
}
