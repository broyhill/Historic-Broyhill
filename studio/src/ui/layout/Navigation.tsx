import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '../lib/cn'
import { useSlidingPill } from '../lib/useSlidingPill'

export type NavItem = { id: string; label: string; icon: ReactNode; badge?: ReactNode; group?: string }

/** App background: blobs in the tenant color + grain. */
export function Background() {
  return (
    <div className="bg-fx" aria-hidden>
      <div className="blob a" />
      <div className="blob b" />
      <div className="blob c" />
      <svg>
        <filter id="grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" />
      </svg>
    </div>
  )
}

/** Vertical list with the Glass sliding pill. Labeled groups ("Overview", "CRM"…). */
export function NavList({
  items,
  activeId,
  onSelect,
  collapsed,
}: {
  items: NavItem[]
  activeId: string
  onSelect: (id: string) => void
  collapsed?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)
  const pill = useSlidingPill(ref, `${activeId}-${collapsed}`, 'y')
  // In short windows the list scrolls: keeps the active item in view.
  useEffect(() => { ref.current?.querySelector('[data-pill-active="true"]')?.scrollIntoView({ block: 'nearest' }) }, [activeId])
  return (
    <div ref={ref} className="relative">
      <span aria-hidden style={pill} className="absolute inset-x-0 rounded-control bg-accent shadow-[0_8px_24px_-10px_var(--ac),inset_0_1px_0_rgb(255_255_255/.35)]" />
      {items.map((it, i) => {
        const header = it.group && (i === 0 || items[i - 1].group !== it.group) ? it.group : null
        const on = it.id === activeId
        return (
          <div key={it.id}>
            {header && (
              <div className={cn('flex h-[26px] items-end px-3 pb-[7px] text-[10.5px] tracking-[.1em] text-fg-3 uppercase transition-opacity', collapsed && 'opacity-0')}>{header}</div>
            )}
            <button
              type="button"
              data-pill-active={on}
              aria-current={on ? 'page' : undefined}
              title={collapsed ? it.label : undefined}
              onClick={() => onSelect(it.id)}
              className={cn(
                'relative z-10 mb-0.5 flex h-11 w-full items-center gap-3 rounded-control px-3 text-left text-[13.5px] transition-[color,background-color] delay-75 duration-300 md:h-9',
                on ? 'font-medium text-accent-fg' : 'text-fg-2 hover:bg-g2 hover:text-fg',
              )}
            >
              <span className="size-[18px] shrink-0 [&>svg]:size-[18px]">{it.icon}</span>
              <span className={cn('flex-1 whitespace-nowrap transition-opacity duration-200', collapsed && 'pointer-events-none opacity-0')}>{it.label}</span>
              {it.badge != null && (
                <span className={cn('grid h-[18px] min-w-[18px] place-items-center rounded-full px-1.5 text-[10.5px] font-semibold', on ? 'bg-black/15' : 'bg-accent text-accent-fg', collapsed && 'absolute top-0.5 left-[26px] scale-75')}>
                  {it.badge}
                </span>
              )}
            </button>
          </div>
        )
      })}
    </div>
  )
}

/** Icon rail on the left (dock mode, desktop): circular pill and a label on hover/focus. */
export function Rail({ items, activeId, onSelect }: { items: NavItem[]; activeId: string; onSelect: (id: string) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const pill = useSlidingPill(ref, activeId, 'y')
  return (
    <nav aria-label="Main menu" className="glass fixed top-1/2 left-4 z-30 hidden -translate-y-1/2 rounded-full p-1.5 animate-slide-in md:block">
      <div ref={ref} className="relative flex flex-col gap-1.5">
        <span aria-hidden style={pill} className="absolute inset-x-0 rounded-full bg-accent shadow-[0_8px_22px_-8px_var(--ac)]" />
        {items.map((it) => {
          const on = it.id === activeId
          return (
            <button
              key={it.id}
              type="button"
              data-pill-active={on}
              aria-current={on ? 'page' : undefined}
              aria-label={it.label}
              onClick={() => onSelect(it.id)}
              className={cn('group relative z-10 grid size-10 place-items-center rounded-full transition-colors delay-75 duration-300 [&>svg]:size-[18px]', on ? 'text-accent-fg' : 'text-fg-2 hover:bg-g3 hover:text-fg')}
            >
              {it.icon}
              <span className="pointer-events-none absolute top-1/2 left-[calc(100%+14px)] -translate-x-1.5 -translate-y-1/2 rounded-full bg-fg px-3 py-1.5 text-xs font-medium whitespace-nowrap text-bg opacity-0 transition-[opacity,translate] duration-200 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
                {it.label}
              </span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}

/** Floating dock at the bottom (the "dock" layout of the Tourmaline and Topaz themes; also great on mobile). */
export function Dock({ items, activeId, onSelect, action }: { items: NavItem[]; activeId: string; onSelect: (id: string) => void; action?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const pill = useSlidingPill(ref, activeId, 'x')
  return (
    <nav aria-label="Quick navigation" className="glass fixed bottom-[calc(12px+env(safe-area-inset-bottom))] left-1/2 z-30 flex max-w-[calc(100%-24px)] -translate-x-1/2 items-center gap-1.5 rounded-full p-[5px] animate-sheet-up">
      <div className="min-w-0 overflow-x-auto rounded-full">
        <div ref={ref} className="relative flex">
          <span aria-hidden style={pill} className="absolute inset-y-0 rounded-full bg-accent shadow-[0_6px_16px_-8px_var(--ac)]" />
          {items.map((it) => {
            const on = it.id === activeId
            return (
              <button
                key={it.id}
                type="button"
                data-pill-active={on}
                aria-current={on ? 'page' : undefined}
                onClick={() => onSelect(it.id)}
                className={cn('relative z-10 flex h-11 items-center gap-2 rounded-full px-3.5 text-[12.5px] whitespace-nowrap transition-colors delay-75 duration-300 md:h-9', on ? 'font-medium text-accent-fg' : 'text-fg-2 hover:text-fg')}
              >
                <span className="[&>svg]:size-4" aria-hidden>{it.icon}</span>
                <span className={cn(!on && 'max-sm:sr-only')}>{it.label}</span>
              </button>
            )
          })}
        </div>
      </div>
      {action}
    </nav>
  )
}
