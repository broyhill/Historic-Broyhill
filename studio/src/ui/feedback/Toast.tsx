import { Check } from 'lucide-react'
import { create } from 'zustand'

type ToastItem = { id: number; message: string }
type ToastStore = { items: ToastItem[]; push: (m: string) => void; dismiss: (id: number) => void }

const useToastStore = create<ToastStore>((set) => ({
  items: [],
  push: (message) => {
    const id = Date.now() + Math.random()
    set((s) => ({ items: [...s.items.slice(-2), { id, message }] }))
    setTimeout(() => set((s) => ({ items: s.items.filter((t) => t.id !== id) })), 3000)
  },
  dismiss: (id) => set((s) => ({ items: s.items.filter((t) => t.id !== id) })),
}))

/** Shows a short confirmation at the bottom of the screen. */
export const toast = (message: string) => useToastStore.getState().push(message)

/** Mount once at the root of the app. */
export function Toaster() {
  const items = useToastStore((s) => s.items)
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 bottom-[calc(16px+env(safe-area-inset-bottom))] z-[90] flex flex-col items-center gap-2"
    >
      {items.map((t) => (
        <div key={t.id} className="pop pointer-events-auto flex max-w-full items-center gap-2.5 rounded-[14px] py-2.5 pr-4 pl-3 text-[13px] animate-sheet-up">
          <span className="grid size-[26px] shrink-0 place-items-center rounded-lg bg-accent text-accent-fg"><Check className="size-3.5" aria-hidden /></span>
          {t.message}
        </div>
      ))}
    </div>
  )
}
