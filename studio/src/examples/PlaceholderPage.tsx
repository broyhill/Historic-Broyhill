import { Columns3 } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import { Button, EmptyState, GlassCard } from '@/ui'
import { NAV } from '@/app/nav'

/** Pages still to be built. */
export default function PlaceholderPage() {
  const loc = useLocation()
  const nav = useNavigate()
  const item = NAV.find((n) => n.path !== '/' && loc.pathname.startsWith(n.path))
  return (
    <>
      <h1 className="text-2xl font-medium tracking-tight sm:text-[32px]">{item?.label ?? 'Page'}</h1>
      <GlassCard>
        <EmptyState
          icon={<Columns3 className="size-5" />}
          title="This page comes in the next phase"
          description="It will be built with the same components from src/ui."
          action={<Button size="sm" onClick={() => nav('/')}>Back to home</Button>}
        />
      </GlassCard>
    </>
  )
}
