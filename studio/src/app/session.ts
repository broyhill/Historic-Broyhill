import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type Session = { user: { name: string; email: string; role: string } | null; signIn: (email: string) => void; signOut: () => void }

/** Mock session for the template. Replace it with your backend auth (httpOnly cookie). */
export const useSession = create<Session>()(
  persist(
    (set) => ({
      user: null,
      signIn: (email) => set({ user: { name: 'Helena Duarte', email, role: 'Head of Sales' } }),
      signOut: () => set({ user: null }),
    }),
    {
      name: 'glass.session',
    },
  ),
)
