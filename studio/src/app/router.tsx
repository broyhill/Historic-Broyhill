import { lazy, Suspense, type ComponentType, type LazyExoticComponent, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, useRouteError } from 'react-router'
import { ErrorState, Skeleton } from '@/ui'
import { AppShell } from './AppShell'
import { useSession } from './session'

// Each page is its own chunk: the first route only loads what it needs.
const LoginPage = lazy(() => import('@/examples/login/LoginPage'))
const pages: Record<string, LazyExoticComponent<ComponentType>> = {
  home: lazy(() => import('@/examples/home/HomePage')),
  dashboard: lazy(() => import('@/examples/dashboard/DashboardPage')),
  boards: lazy(() => import('@/examples/boards/BoardsPage')),
  inbox: lazy(() => import('@/examples/inbox/InboxPage')),
  contacts: lazy(() => import('@/examples/contacts/ContactsPage')),
  record: lazy(() => import('@/examples/record/RecordPage')),
  import: lazy(() => import('@/examples/import/ImportPage')),
  companies: lazy(() => import('@/examples/companies/CompaniesPage')),
  deals: lazy(() => import('@/examples/deals/DealsPage')),
  funnel: lazy(() => import('@/ecosystems/funnel/DonorFunnelPage')),
  intelligence: lazy(() => import('@/ecosystems/intelligence/DonorIntelligencePage')),
  orchestration: lazy(() => import('@/ecosystems/orchestration/OrchestrationPage')),
  money: lazy(() => import('@/ecosystems/money/MoneyPage')),
  phonebank: lazy(() => import('@/ecosystems/phonebank/PhoneBankPage')),
  social: lazy(() => import('@/ecosystems/social/SocialPage')),
  wizard: lazy(() => import('@/ecosystems/wizard/WizardPage')),
  calendar: lazy(() => import('@/examples/calendar/CalendarPage')),
  reports: lazy(() => import('@/examples/reports/ReportsPage')),
  settings: lazy(() => import('@/examples/settings/SettingsPage')),
  profile: lazy(() => import('@/examples/profile/ProfilePage')),
  agent: lazy(() => import('@/examples/agent/AgentPage')),
  migration: lazy(() => import('@/examples/migration/MigrationPage')),
  checkout: lazy(() => import('@/examples/checkout/CheckoutPage')),
  carousel: lazy(() => import('@/examples/carousel/CarouselPage')),
  wallet: lazy(() => import('@/examples/wallet/WalletPage')),
  components: lazy(() => import('@/showcase/ComponentsPage')),
  placeholder: lazy(() => import('@/examples/PlaceholderPage')),
}

function Page({ name }: { name: keyof typeof pages }) {
  const C = pages[name]
  return (
    <Suspense fallback={<div className="grid gap-3"><Skeleton className="h-10 w-1/3" /><Skeleton className="h-48" /></div>}>
      <C />
    </Suspense>
  )
}

function RequireSession({ children }: { children: ReactNode }) {
  const user = useSession((s) => s.user)
  return user ? children : <Navigate to="/login" replace />
}

function RouteError() {
  const err = useRouteError()
  return <div className="p-6"><ErrorState message={err instanceof Error ? err.message : 'Something went wrong.'} onRetry={() => location.reload()} /></div>
}

export const router = createBrowserRouter([
  { path: '/login', element: <Suspense><LoginPage /></Suspense>, errorElement: <RouteError /> },
  // Full-screen page: it has its own menu instead of the shell.
  { path: '/boards', element: <RequireSession><Page name="boards" /></RequireSession>, errorElement: <RouteError /> },
  {
    path: '/',
    element: <RequireSession><AppShell /></RequireSession>,
    errorElement: <RouteError />,
    children: [
      { index: true, element: <Page name="home" /> },
      { path: 'dashboard', element: <Page name="dashboard" /> },
      { path: 'conversations', element: <Page name="inbox" /> },
      { path: 'contacts', element: <Page name="contacts" /> },
      { path: 'contacts/new', element: <Page name="record" /> },
      { path: 'contacts/import', element: <Page name="import" /> },
      { path: 'contacts/:id', element: <Page name="record" /> },
      { path: 'companies', element: <Page name="companies" /> },
      { path: 'deals', element: <Page name="deals" /> },
      { path: 'funnel', element: <Page name="funnel" /> },
      { path: 'intelligence', element: <Page name="intelligence" /> },
      { path: 'orchestration', element: <Page name="orchestration" /> },
      { path: 'money', element: <Page name="money" /> },
      { path: 'phone-bank', element: <Page name="phonebank" /> },
      { path: 'social', element: <Page name="social" /> },
      { path: 'wizard', element: <Page name="wizard" /> },
      { path: 'calendar', element: <Page name="calendar" /> },
      { path: 'reports', element: <Page name="reports" /> },
      { path: 'settings', element: <Page name="settings" /> },
      { path: 'profile', element: <Page name="profile" /> },
      { path: 'agents/new', element: <Page name="agent" /> },
      { path: 'migration', element: <Page name="migration" /> },
      { path: 'checkout', element: <Page name="checkout" /> },
      { path: 'carousel', element: <Page name="carousel" /> },
      { path: 'wallet', element: <Page name="wallet" /> },
      { path: 'components', element: <Page name="components" /> },
      { path: 'help', element: <Page name="placeholder" /> },
      { path: '*', element: <Navigate to="/" replace /> },
    ],
  },
])
