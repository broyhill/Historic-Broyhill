import { Popover } from 'radix-ui'
import { IconButton, SegmentedControl, cn } from '@/ui'
import { TENANTS, useTheme, type Layout, type Mode } from './theme'

/** Multicolor button: theme, appearance and navigation. */
export function ThemePicker() {
  const { tenant, mode, layout, setTenant, setMode, setLayout } = useTheme()
  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <IconButton label="Theme, appearance and navigation" round icon={<span className="size-5 rounded-full shadow-[inset_0_0_0_2px_rgb(255_255_255/.35)]" style={{ background: 'conic-gradient(#1FCB8E,#D8F35E,#F26A2B,#E5338C,#8B74FF,#3F5EFF,#5CC8F2,#1A7F8C,#1FCB8E)' }} />} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content sideOffset={8} align="end" collisionPadding={12} className="pop z-50 w-[min(320px,calc(100vw-24px))] animate-pop-in rounded-2xl p-2">
          <p className="px-2 pt-1.5 pb-1 text-[11px] tracking-[.08em] text-fg-3 uppercase">Workspace theme</p>
          <div className="grid grid-cols-2 gap-1.5 p-0.5">
            {TENANTS.map((x) => (
              <button key={x.id} type="button" aria-pressed={x.id === tenant} onClick={() => setTenant(x.id)} className={cn('flex min-w-0 items-center gap-2 rounded-xl border p-2 text-left transition-colors', x.id === tenant ? 'border-accent bg-soft' : 'border-line bg-g2 hover:bg-g3')}>
                <span className="size-[22px] shrink-0 rounded-full shadow-[inset_0_0_0_2px_rgb(255_255_255/.3)]" style={{ background: x.swatch }} aria-hidden />
                <span className="min-w-0"><b className="block text-[12.5px] font-medium">{x.name}</b><span className="block truncate text-[11px] text-fg-3">{x.description}</span></span>
              </button>
            ))}
          </div>
          <p className="px-2 pt-2.5 pb-1 text-[11px] tracking-[.08em] text-fg-3 uppercase">Appearance</p>
          <div className="px-0.5"><SegmentedControl<Mode> aria-label="Appearance" value={mode} onChange={setMode} options={[{ value: 'dark', label: 'Dark' }, { value: 'light', label: 'Light' }]} /></div>
          <p className="px-2 pt-2.5 pb-1 text-[11px] tracking-[.08em] text-fg-3 uppercase">Navigation</p>
          <div className="px-0.5 pb-1"><SegmentedControl<Layout> aria-label="Navigation" value={layout} onChange={setLayout} options={[{ value: 'sidebar', label: 'Sidebar' }, { value: 'dock', label: 'Floating dock' }]} /></div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
