import { useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router'
import { Dialog as RDialog } from 'radix-ui'
import { Bell, Bot, Building2, ScanText, ChevronDown, Gem, LogOut, Menu as MenuIcon, Moon, PanelLeft, Plus, Search, SquareKanban, Sun, Upload, User, UserPlus, X } from 'lucide-react'
import { Avatar, Background, Dock, IconButton, Input, Menu, NavList, Rail, cn, toast } from '@/ui'
import { DOCK_IDS, NAV, activeNav } from './nav'
import { useSession } from './session'
import { TENANTS, currentTenant, useTheme } from './theme'
import { ThemePicker } from './ThemePicker'

/** Extra breadcrumb label for pages that are not in the menu. */
const SUBPAGES: Record<string, string> = {
  '/profile': 'My profile',
  '/agents/new': 'New agent',
  '/contacts/new': 'New contact',
  '/contacts/import': 'Import CSV',
}

export function AppShell() {
  const { tenant, mode, layout, toggleMode } = useTheme()
  const t = currentTenant(tenant)
  const user = useSession((s) => s.user)
  const signOut = useSession((s) => s.signOut)
  const nav = useNavigate()
  const loc = useLocation()
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)

  const active = activeNav(loc.pathname)
  const go = (id: string) => {
    const item = NAV.find((n) => n.id === id)
    if (item) nav(item.path)
    setDrawer(false)
  }

  const sidebar = (inDrawer: boolean) => (
    <div className="flex h-full flex-col">
      <div className={cn('mb-3.5 flex items-center gap-1.5', collapsed && !inDrawer && 'flex-col')}>
        <WorkspaceSwitcher compact={collapsed && !inDrawer} />
        {inDrawer ? (
          <RDialog.Close asChild><IconButton label="Close menu" size="sm" variant="ghost" icon={<X className="size-4" />} /></RDialog.Close>
        ) : (
          <IconButton label={collapsed ? 'Expand menu' : 'Collapse menu'} size="sm" variant="ghost" icon={<PanelLeft className="size-4" />} onClick={() => setCollapsed((c) => !c)} />
        )}
      </div>
      {/* Scrolls in short windows; the negative margin keeps the active item's shadow. */}
      <div className="-mx-2.5 min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-2.5 [scrollbar-width:none]">
        <NavList items={NAV} activeId={active?.id ?? 'home'} onSelect={go} collapsed={collapsed && !inDrawer} />
      </div>
      <button type="button" onClick={() => { nav('/profile'); setDrawer(false) }} aria-label="My profile" className="mt-2 flex shrink-0 items-center gap-2.5 rounded-control p-1.5 text-left hover:bg-g2">
        <Avatar name={user?.name ?? 'Guest'} size="sm" online />
        {!(collapsed && !inDrawer) && (
          <div className="min-w-0 flex-1">
            <b className="block truncate text-[13px] font-medium">{user?.name}</b>
            <span className="block truncate text-xs text-fg-3">{user?.role} · view profile</span>
          </div>
        )}
      </button>
    </div>
  )

  return (
    <div className="min-h-dvh">
      <Background />
      <div className={cn('flex min-h-dvh items-start gap-4 p-2.5 sm:p-4', layout === 'dock' && 'pb-24 md:pl-[84px]')}>
        {layout === 'sidebar' && (
          <aside
            aria-label="Main menu"
            className={cn('glass sticky top-4 hidden h-[calc(100dvh-32px)] min-h-[600px] shrink-0 rounded-shell px-2.5 py-3 transition-[width] duration-500 ease-[var(--ease-in-out)] md:block', collapsed ? 'w-[66px]' : 'w-60')}
          >
            {sidebar(false)}
          </aside>
        )}

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <header className="glass relative z-20 flex flex-wrap items-center gap-2 rounded-2xl p-2 sm:flex-nowrap sm:pl-3.5">
            {layout === 'sidebar' && (
              <RDialog.Root open={drawer} onOpenChange={setDrawer}>
                <RDialog.Trigger asChild>
                  <IconButton label="Open menu" icon={<MenuIcon className="size-[18px]" />} className="md:hidden" />
                </RDialog.Trigger>
                <RDialog.Portal>
                  <RDialog.Overlay className="fixed inset-0 z-40 bg-black/40 backdrop-blur-[3px] animate-fade-in" />
                  <RDialog.Content className="glass fixed top-3 bottom-3 left-3 z-50 w-[min(280px,calc(100%-24px))] rounded-shell bg-pop px-2.5 py-3 outline-none animate-slide-in">
                    <RDialog.Title className="sr-only">Menu</RDialog.Title>
                    <RDialog.Description className="sr-only">Main navigation</RDialog.Description>
                    {sidebar(true)}
                  </RDialog.Content>
                </RDialog.Portal>
              </RDialog.Root>
            )}
            <div className="hidden items-center gap-2 text-[13px] text-fg-3 sm:flex">
              <span>{t.name}</span>
              <span aria-hidden>›</span>
              <b className="font-medium text-fg">{active?.label}</b>
              {SUBPAGES[loc.pathname] && <><span aria-hidden>›</span><b className="font-medium text-fg">{SUBPAGES[loc.pathname]}</b></>}
            </div>
            <div className="order-last w-full sm:order-none sm:ml-auto sm:w-[min(340px,40vw)]">
              <Input type="search" placeholder="Search contacts, companies, pages…" aria-label="Search" icon={<Search className="size-4" />} />
            </div>
            <div className="ml-auto flex items-center gap-2 sm:ml-0">
              <Menu
                label="Create new"
                trigger={<IconButton label="Create new" variant="accent" icon={<Plus className="size-4" />} />}
                items={[
                  { label: 'Contact', icon: <UserPlus className="size-4" />, onSelect: () => nav('/contacts/new') },
                  { label: 'Deal', icon: <SquareKanban className="size-4" />, onSelect: () => nav('/deals') },
                  { label: 'Company', icon: <Building2 className="size-4" />, onSelect: () => nav('/companies') },
                  'separator',
                  { label: 'Contact from a document', icon: <ScanText className="size-4" />, onSelect: () => nav('/contacts?doc=1') },
                  { label: 'Import CSV', icon: <Upload className="size-4" />, onSelect: () => nav('/contacts/import') },
                  { label: 'AI agent', icon: <Bot className="size-4" />, onSelect: () => nav('/agents/new') },
                ]}
              />
              <ThemePicker />
              <IconButton label={mode === 'dark' ? 'Use light theme' : 'Use dark theme'} icon={mode === 'dark' ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />} onClick={toggleMode} />
              <IconButton label="Notifications" icon={<Bell className="size-[18px]" />} badge={3} onClick={() => toast("You're all caught up")} />
              <Menu
                label="Account"
                trigger={<button type="button" aria-label="Account" className="hidden rounded-full sm:block"><Avatar name={user?.name ?? '?'} /></button>}
                items={[
                  { label: 'My profile', icon: <User className="size-4" />, onSelect: () => nav('/profile') },
                  'separator',
                  { label: 'Sign out', icon: <LogOut className="size-4" />, danger: true, onSelect: () => { signOut(); nav('/login') } },
                ]}
              />
            </div>
          </header>

          <main key={loc.pathname} className="flex animate-page-in flex-col gap-[18px] pb-10">
            <Outlet />
          </main>
        </div>
      </div>

      {layout === 'dock' && <Rail items={NAV} activeId={active?.id ?? 'home'} onSelect={go} />}
      {layout === 'dock' && (
        <Dock
          items={NAV.filter((n) => DOCK_IDS.includes(n.id))}
          activeId={active?.id ?? 'home'}
          onSelect={go}
          action={<IconButton label="Settings" round icon={<MenuIcon className="size-4" />} onClick={() => nav('/settings')} />}
        />
      )}
    </div>
  )
}

function WorkspaceSwitcher({ compact }: { compact: boolean }) {
  const { tenant, setTenant } = useTheme()
  const t = currentTenant(tenant)
  return (
    <Menu
      align="start"
      label="Switch workspace"
      trigger={
        <button type="button" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-control p-1 text-left hover:bg-g2" aria-label="Switch workspace">
          <span className="grid size-[34px] shrink-0 place-items-center rounded-[10px] bg-accent text-accent-fg shadow-accent"><Gem className="size-[18px]" aria-hidden /></span>
          {!compact && (
            <span className="min-w-0">
              <b className="flex items-center gap-1 text-[15px] font-semibold">{t.name}<ChevronDown className="size-3.5" aria-hidden /></b>
              <span className="block truncate text-[11px] text-fg-3">{t.plan} plan</span>
            </span>
          )}
        </button>
      }
      items={TENANTS.map((x) => ({
        label: `${x.name} · ${x.description}`,
        icon: <span className="size-3.5 rounded-full" style={{ background: x.swatch }} aria-hidden />,
        onSelect: () => { setTenant(x.id); toast(`${x.name} workspace is active`) },
      }))}
    />
  )
}
