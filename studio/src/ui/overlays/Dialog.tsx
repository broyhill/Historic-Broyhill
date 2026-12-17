import type { ReactNode } from 'react'
import { Dialog as R } from 'radix-ui'
import { X } from 'lucide-react'
import { cn } from '../lib/cn'
import { IconButton } from '../primitives/IconButton'

type Base = { open: boolean; onOpenChange: (o: boolean) => void; title: ReactNode; description?: ReactNode; children: ReactNode; footer?: ReactNode }

const overlay = 'fixed inset-0 z-[80] bg-black/45 backdrop-blur-[6px] animate-fade-in'

/** Centered dialog (on mobile it becomes a bottom sheet). */
export function Dialog({ open, onOpenChange, title, description, children, footer, className }: Base & { className?: string }) {
  return (
    <R.Root open={open} onOpenChange={onOpenChange}>
      <R.Portal>
        <R.Overlay className={overlay} />
        <R.Content
          className={cn(
            'pop fixed z-[81] flex max-h-[calc(100dvh-24px)] flex-col overflow-auto rounded-[22px] p-5 outline-none',
            'inset-x-2 bottom-[calc(8px+env(safe-area-inset-bottom))] animate-sheet-up',
            'sm:inset-auto sm:top-1/2 sm:left-1/2 sm:w-[min(520px,calc(100%-32px))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:animate-pop-in sm:p-[22px]',
            className,
          )}
        >
          <Header title={title} description={description} />
          {children}
          {footer && <div className="mt-2 flex justify-end gap-2">{footer}</div>}
        </R.Content>
      </R.Portal>
    </R.Root>
  )
}

/** Side panel (desktop) / bottom sheet (mobile). */
export function Sheet({ open, onOpenChange, title, description, children, footer }: Base) {
  return (
    <R.Root open={open} onOpenChange={onOpenChange}>
      <R.Portal>
        <R.Overlay className={overlay} />
        <R.Content
          className={cn(
            'pop fixed z-[81] flex flex-col gap-3.5 overflow-auto rounded-[22px] p-5 outline-none',
            'inset-x-2 bottom-[calc(8px+env(safe-area-inset-bottom))] max-h-[88dvh] animate-sheet-up',
            'sm:inset-x-auto sm:top-3 sm:right-3 sm:bottom-3 sm:max-h-none sm:w-[min(420px,calc(100%-24px))] sm:animate-slide-in sm:p-[22px]',
          )}
        >
          <Header title={title} description={description} />
          <div className="flex flex-1 flex-col gap-3.5">{children}</div>
          {footer && <div className="flex gap-2">{footer}</div>}
        </R.Content>
      </R.Portal>
    </R.Root>
  )
}

function Header({ title, description }: { title: ReactNode; description?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <R.Title className="m-0 text-xl font-medium">{title}</R.Title>
        {description ? <R.Description className="mt-0.5 text-xs text-fg-3">{description}</R.Description> : <R.Description className="sr-only">{String(title)}</R.Description>}
      </div>
      <R.Close asChild>
        <IconButton label="Close" size="sm" icon={<X className="size-4" />} />
      </R.Close>
    </div>
  )
}
