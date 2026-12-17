import { useEffect } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type TenantId = 'bgop' | 'emerald' | 'peridot' | 'aquamarine' | 'tourmaline' | 'topaz' | 'sapphire' | 'amethyst' | 'onyx' | 'rubellite' | 'diamond'
export type Mode = 'dark' | 'light'
export type Layout = 'sidebar' | 'dock'

export type Tenant = {
  id: TenantId
  name: string
  swatch: string
  description: string
  defaultMode: Mode
  defaultLayout: Layout
  plan: string
}

/** Each tenant is a skin named after a gemstone: only the accent color, background and default navigation change. */
export const TENANTS: Tenant[] = [
  { id: 'bgop', name: 'NC First', swatch: '#D7263D', description: 'Carolina crimson', defaultMode: 'dark', defaultLayout: 'sidebar', plan: 'Platform' },
  { id: 'sapphire', name: 'Sapphire', swatch: '#3F5EFF', description: 'Deep blue', defaultMode: 'dark', defaultLayout: 'sidebar', plan: 'Enterprise' },
  { id: 'emerald', name: 'Emerald', swatch: '#1FCB8E', description: 'Vivid green', defaultMode: 'dark', defaultLayout: 'sidebar', plan: 'Pro' },
  { id: 'rubellite', name: 'Rubellite', swatch: '#E5338C', description: 'Intense pink', defaultMode: 'light', defaultLayout: 'dock', plan: 'Pro' },
  { id: 'topaz', name: 'Topaz', swatch: '#F26A2B', description: 'Imperial orange', defaultMode: 'light', defaultLayout: 'dock', plan: 'Starter' },
  { id: 'amethyst', name: 'Amethyst', swatch: '#8B74FF', description: 'Violet', defaultMode: 'dark', defaultLayout: 'sidebar', plan: 'Business' },
  { id: 'aquamarine', name: 'Aquamarine', swatch: '#5CC8F2', description: 'Light blue', defaultMode: 'dark', defaultLayout: 'sidebar', plan: 'Enterprise' },
  { id: 'peridot', name: 'Peridot', swatch: '#D8F35E', description: 'Lime green', defaultMode: 'dark', defaultLayout: 'sidebar', plan: 'Business' },
  { id: 'tourmaline', name: 'Tourmaline', swatch: '#1A7F8C', description: 'Teal', defaultMode: 'light', defaultLayout: 'dock', plan: 'Pro' },
  { id: 'onyx', name: 'Onyx', swatch: 'conic-gradient(#1A1A1C 0 50%,#F0EEE9 0)', description: 'Black and ivory', defaultMode: 'light', defaultLayout: 'sidebar', plan: 'Enterprise' },
  { id: 'diamond', name: 'Diamond', swatch: 'conic-gradient(#111316 0 40%,#EA580C 0 52%,#F4F5F7 0)', description: 'White and sparkle', defaultMode: 'light', defaultLayout: 'sidebar', plan: 'Business' },
]

type ThemeState = {
  tenant: TenantId
  mode: Mode
  layout: Layout
  setTenant: (t: TenantId) => void
  setMode: (m: Mode) => void
  toggleMode: () => void
  setLayout: (l: Layout) => void
}

export const useTheme = create<ThemeState>()(
  persist(
    (set) => ({
      tenant: 'bgop',
      mode: 'dark',
      layout: 'sidebar',
      // Switching tenant applies that brand's default mode and navigation.
      setTenant: (t) => {
        const ten = TENANTS.find((x) => x.id === t)!
        set({ tenant: t, mode: ten.defaultMode, layout: ten.defaultLayout })
      },
      setMode: (mode) => set({ mode }),
      toggleMode: () => set((s) => ({ mode: s.mode === 'dark' ? 'light' : 'dark' })),
      setLayout: (layout) => set({ layout }),
    }),
    {
      name: 'glass.theme',
    },
  ),
)

export const currentTenant = (id: TenantId) => TENANTS.find((t) => t.id === id)!

/** Applies tenant and mode to <html> (the tokens in tokens.css read these attributes). */
export function useApplyTheme() {
  const { tenant, mode } = useTheme()
  useEffect(() => {
    const el = document.documentElement
    el.dataset.tenant = tenant
    el.dataset.mode = mode
    const bg = getComputedStyle(el).getPropertyValue('--bg').trim()
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', bg)
  }, [tenant, mode])
}
