import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Popover } from 'radix-ui'
import { Check, ChevronDown, Search } from 'lucide-react'
import { cn } from '../lib/cn'
import { Avatar, type AvatarTone } from '../primitives/Avatar'

export type SelectOption = {
  value: string
  label: string
  description?: string
  /** Colored dot (status). */
  color?: string
  /** Shows an avatar with the label's initials. */
  avatar?: boolean | AvatarTone
  /** Icon or logo on the left (e.g. <BankLogo />). */
  icon?: ReactNode
}

type Common = {
  options: SelectOption[]
  placeholder?: string
  /** Search field at the top of the list (Enter picks the first, Esc closes). */
  searchable?: boolean
  searchPlaceholder?: string
  size?: 'sm' | 'md'
  invalid?: boolean
  id?: string
  className?: string
  'aria-label'?: string
  'aria-describedby'?: string
  /** Field text from the chosen option (e.g. "Status" when empty). */
  renderValue?: (selected: SelectOption[]) => ReactNode
}
type Single = Common & { multiple?: false; value: string; onChange: (v: string) => void }
type Multi = Common & { multiple: true; value: string[]; onChange: (v: string[]) => void }

/** Glass Select: replaces the native select. Simple, with search, with status, with avatar or multiple. */
export function Select(props: Single | Multi) {
  const { options, placeholder = 'Select…', searchable, searchPlaceholder = 'Search…', size = 'md', invalid, id, className, renderValue } = props
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [active, setActive] = useState(0)
  const listId = useId()
  const listRef = useRef<HTMLDivElement>(null)

  const selectedValues = props.multiple ? props.value : props.value ? [props.value] : []
  const selected = options.filter((o) => selectedValues.includes(o.value))
  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase()
    return t ? options.filter((o) => `${o.label} ${o.description ?? ''}`.toLowerCase().includes(t)) : options
  }, [options, q])

  const pick = (v: string) => {
    if (props.multiple) {
      props.onChange(props.value.includes(v) ? props.value.filter((x) => x !== v) : [...props.value, v])
    } else {
      props.onChange(v)
      setOpen(false)
    }
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(filtered.length - 1, a + 1)) }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)) }
    if (e.key === 'Enter' && filtered[active]) { e.preventDefault(); pick(filtered[active].value) }
  }

  const single = !props.multiple ? selected[0] : undefined
  const display: ReactNode = renderValue
    ? renderValue(selected)
    : props.multiple
      ? selected.length
        ? <span className="flex flex-wrap gap-1">{selected.slice(0, 2).map((o) => <span key={o.value} className="rounded-full bg-soft px-2 text-xs font-medium text-ink">{o.label}</span>)}{selected.length > 2 && <span className="text-xs text-fg-3">+{selected.length - 2}</span>}</span>
        : null
      : single?.label

  return (
    <Popover.Root
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (o) { setQ(''); setActive(Math.max(0, options.findIndex((x) => x.value === selectedValues[0]))) }
      }}
    >
      <Popover.Trigger asChild>
        <button
          id={id}
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-haspopup="listbox"
          aria-invalid={invalid || undefined}
          aria-label={props['aria-label']}
          aria-describedby={props['aria-describedby']}
          onKeyDown={!searchable && open ? onKey : undefined}
          className={cn(
            'flex w-full min-w-0 items-center gap-2 rounded-control border border-line bg-g2 pr-2.5 pl-3 text-left text-fg transition-[border-color,box-shadow,background-color] duration-200 hover:bg-g3 data-[state=open]:border-accent data-[state=open]:shadow-[0_0_0_4px_var(--soft)] aria-[invalid=true]:border-bad',
            size === 'md' ? 'min-h-11 text-sm md:min-h-[42px]' : 'min-h-10 text-[13px] md:min-h-[38px]',
            className,
          )}
        >
          {single?.color && <span className="size-2 shrink-0 rounded-full" style={{ background: single.color }} aria-hidden />}
          {single?.icon && <span className="flex shrink-0" aria-hidden>{single.icon}</span>}
          {single?.avatar && <Avatar name={single.label} size="xs" tone={typeof single.avatar === 'string' ? single.avatar : undefined} />}
          <span className={cn('min-w-0 flex-1 truncate', !display && 'text-fg-3')}>{display || placeholder}</span>
          <ChevronDown className={cn('size-4 shrink-0 text-fg-3 transition-transform duration-300 ease-[var(--ease-out-expo)]', open && 'rotate-180')} aria-hidden />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          sideOffset={6}
          align="start"
          collisionPadding={12}
          onOpenAutoFocus={(e) => { if (!searchable) { e.preventDefault(); listRef.current?.focus() } }}
          className="pop z-50 max-h-[min(320px,var(--radix-popover-content-available-height))] w-[max(var(--radix-popover-trigger-width),200px)] max-w-[min(320px,calc(100vw-24px))] origin-[var(--radix-popover-content-transform-origin)] animate-pop-in overflow-auto rounded-[14px] p-1.5"
        >
          {searchable && (
            <div className="sticky -top-1.5 z-10 -mx-1.5 -mt-1.5 mb-1 bg-pop px-1.5 pt-1.5">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-fg-3" aria-hidden />
                <input
                  autoFocus
                  value={q}
                  onChange={(e) => { setQ(e.target.value); setActive(0) }}
                  onKeyDown={onKey}
                  placeholder={searchPlaceholder}
                  aria-label={searchPlaceholder}
                  aria-controls={listId}
                  className="h-10 w-full rounded-[10px] border border-line bg-g2 pr-2.5 pl-8 text-[13px] outline-none focus:border-accent md:h-9"
                />
              </div>
            </div>
          )}
          <div
            ref={listRef}
            id={listId}
            role="listbox"
            aria-multiselectable={props.multiple || undefined}
            tabIndex={-1}
            onKeyDown={!searchable ? onKey : undefined}
            className="outline-none"
          >
            {filtered.map((o, i) => {
              const on = selectedValues.includes(o.value)
              return (
                <button
                  key={o.value}
                  type="button"
                  role="option"
                  aria-selected={on}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(o.value)}
                  className={cn(
                    'flex min-h-11 w-full items-center gap-2.5 rounded-[9px] px-2.5 py-2 text-left text-[13px] text-fg-2 md:min-h-0',
                    i === active && 'bg-g3 text-fg',
                    on && 'bg-soft text-fg',
                  )}
                >
                  {props.multiple && (
                    <span className={cn('grid size-[18px] shrink-0 place-items-center rounded-md border-[1.5px]', on ? 'border-accent bg-accent text-accent-fg' : 'border-out')}>
                      {on && <Check className="size-3" strokeWidth={3} aria-hidden />}
                    </span>
                  )}
                  {o.color && <span className="size-2 shrink-0 rounded-full" style={{ background: o.color }} aria-hidden />}
                  {o.icon && <span className="flex shrink-0" aria-hidden>{o.icon}</span>}
                  {o.avatar && <Avatar name={o.label} size="xs" tone={typeof o.avatar === 'string' ? o.avatar : undefined} />}
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium whitespace-nowrap">{o.label}</span>
                    {o.description && <span className="block text-[11px] text-fg-3">{o.description}</span>}
                  </span>
                  {!props.multiple && on && <Check className="size-4 text-ink" aria-hidden />}
                </button>
              )
            })}
            {!filtered.length && <p className="px-2.5 py-2 text-xs text-fg-3">Nothing found</p>}
          </div>
          {props.multiple && (
            <div className="mt-1 flex justify-between border-t border-line px-1 pt-1.5">
              <button type="button" className="rounded-md px-1.5 py-1 text-xs text-ink hover:bg-soft" onClick={() => props.onChange([])}>Clear</button>
              <button type="button" className="rounded-md px-1.5 py-1 text-xs text-ink hover:bg-soft" onClick={() => props.onChange(options.map((o) => o.value))}>Select all</button>
            </div>
          )}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
