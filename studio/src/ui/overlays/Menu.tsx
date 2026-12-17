import type { ReactNode } from 'react'
import { DropdownMenu as R } from 'radix-ui'
import { cn } from '../lib/cn'

export type MenuItem = { label: string; icon?: ReactNode; onSelect: () => void; danger?: boolean } | 'separator'

/** Dropdown menu (e.g. the ⋮ actions of a row). Positions itself and is not clipped by scrolling tables. */
export function Menu({ trigger, items, align = 'end', label }: { trigger: ReactNode; items: MenuItem[]; align?: 'start' | 'end'; label?: string }) {
  return (
    <R.Root>
      <R.Trigger asChild>{trigger}</R.Trigger>
      <R.Portal>
        <R.Content
          align={align}
          sideOffset={6}
          collisionPadding={12}
          aria-label={label}
          className="pop z-50 min-w-[210px] origin-[var(--radix-dropdown-menu-content-transform-origin)] animate-pop-in rounded-[14px] p-1.5"
        >
          {items.map((it, i) =>
            it === 'separator' ? (
              <R.Separator key={i} className="mx-1.5 my-1 h-px bg-line" />
            ) : (
              <R.Item
                key={it.label}
                onSelect={it.onSelect}
                className={cn(
                  'flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[10px] px-2.5 text-[13px] text-fg-2 outline-none data-[highlighted]:bg-g3 data-[highlighted]:text-fg md:min-h-9',
                  it.danger && 'text-bad data-[highlighted]:text-bad',
                )}
              >
                {it.icon}
                {it.label}
              </R.Item>
            ),
          )}
        </R.Content>
      </R.Portal>
    </R.Root>
  )
}
