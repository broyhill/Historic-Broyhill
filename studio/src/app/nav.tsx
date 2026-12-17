import { Banknote, Boxes, Building2, CalendarDays, ChartColumn, Gauge, LayoutDashboard, Megaphone, MessageSquare, Phone, Settings, Share2, SquareKanban, Users, Wand2 } from 'lucide-react'
import type { NavItem } from '@/ui'

/** BGOP / NC First ecosystem nav — one consistent panel over every ecosystem surface.
 *  Each item is an ecosystem; the glitz surfaces (Wizard/Orchestration/Phone Bank/Social/Money)
 *  are the purpose-bought templates, ported in one at a time. */
export const NAV: (NavItem & { path: string; also?: string[] })[] = [
  { id: 'command', path: '/', label: 'Command Center', icon: <LayoutDashboard />, group: 'Command' },
  { id: 'ecosystems', path: '/boards', label: 'Ecosystems', icon: <Boxes />, group: 'Command' },
  { id: 'wizard', path: '/wizard', label: 'The Wizard', icon: <Wand2 />, group: 'Command' },

  { id: 'donors', path: '/contacts', label: 'Donors', icon: <Users />, group: 'Donors' },
  { id: 'intelligence', path: '/intelligence', label: 'Donor Intelligence', icon: <Gauge />, group: 'Donors' },
  { id: 'funnel', path: '/funnel', label: 'Donor Funnel', icon: <SquareKanban />, group: 'Donors', badge: 4 },
  { id: 'committees', path: '/companies', label: 'Committees', icon: <Building2 />, group: 'Donors' },
  { id: 'conversations', path: '/conversations', label: 'Conversations', icon: <MessageSquare />, group: 'Donors', badge: 5 },

  { id: 'orchestration', path: '/orchestration', label: 'Orchestration', icon: <Share2 />, group: 'Cannons' },
  { id: 'phonebank', path: '/phone-bank', label: 'Phone Bank', icon: <Phone />, group: 'Cannons' },
  { id: 'social', path: '/social', label: 'Social', icon: <Megaphone />, group: 'Cannons' },

  { id: 'money', path: '/money', label: 'Money', icon: <Banknote />, group: 'Money' },
  { id: 'reports', path: '/reports', label: 'Reports', icon: <ChartColumn />, group: 'Money' },
  { id: 'calendar', path: '/calendar', label: 'Calendar', icon: <CalendarDays />, group: 'Money' },

  { id: 'settings', path: '/settings', label: 'Settings', icon: <Settings />, group: 'System', also: ['/profile', '/agents'] },
]

export const DOCK_IDS = ['command', 'ecosystems', 'wizard', 'donors', 'funnel', 'conversations', 'money']

export function activeNav(pathname: string) {
  if (pathname === '/') return NAV[0]
  return NAV.find((n) => n.path !== '/' && (pathname.startsWith(n.path) || n.also?.some((p) => pathname.startsWith(p))))
}
