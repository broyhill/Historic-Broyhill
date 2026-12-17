import { create } from 'zustand'
import type { SavedCard } from '@/ui'
import { INITIAL_WALLET } from './mocks'

type WalletState = {
  cards: SavedCard[]
  /** Card in use. */
  selectedId: string | null
  add: (card: Omit<SavedCard, 'id'>) => void
  remove: (id: string) => void
  select: (id: string) => void
}

/** Saved cards, shared between the checkout and the Wallet. Lives in memory: reloading resets it. */
export const useWallet = create<WalletState>()((set) => ({
  cards: INITIAL_WALLET,
  selectedId: 'gold',
  add: (card) => set((s) => {
    const same = (c: SavedCard) => c.last4 === card.last4 && c.expiry === card.expiry && c.identity.brand === card.identity.brand
    if (s.cards.some(same)) return s
    return { cards: [...s.cards, { ...card, id: crypto.randomUUID() }] }
  }),
  remove: (id) => set((s) => ({ cards: s.cards.filter((c) => c.id !== id), selectedId: s.selectedId === id ? null : s.selectedId })),
  select: (selectedId) => set({ selectedId }),
}))
