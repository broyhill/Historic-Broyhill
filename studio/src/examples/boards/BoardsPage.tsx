import { useState, type ReactNode } from 'react'
import { Link, NavLink } from 'react-router'
import { Gem, Moon, Sun } from 'lucide-react'
import {
  BubbleChart, ClockChart, Dot, GlassBars, GlassPanel, GlassScene, GlowLine, HatchBar, PieChart, PillBars, PointerScale, RadarChart, RingChart, SegmentGauge, Sparkline, Switch,
  cn, initials, irisSwitch, toast, useCountUp,
} from '@/ui'
import { NAV } from '@/app/nav'
import { useSession } from '@/app/session'
import { currentTenant, useTheme } from '@/app/theme'
import { ThemePicker } from '@/app/ThemePicker'
import { AVERAGE_TREND, CAMPAIGNS, CHANNELS, GOAL, HEALTH, ORDERS_BY_HOUR, PAYOUTS, PERIODS, REVENUE_TODAY, REVENUE_YESTERDAY, SCALES, TARGETS, type Period } from './mocks'

const money = (v: number) => `$${Math.round(v).toLocaleString('en-US')}`
const links = (ids: string[]) => ids.map((id) => NAV.find((n) => n.id === id)!)
const RAIL = links(['home', 'boards', 'inbox', 'contacts', 'calendar', 'wallet', 'settings'])
const PILLS = links(['home', 'boards', 'contacts', 'reports'])

/** Two dashboards made of thick glass. Each mode has its own screen: the day in dark, the business in light. */
export default function BoardsPage() {
  const mode = useTheme((s) => s.mode)
  return (
    <GlassScene className="grid place-items-center p-3 sm:p-6 lg:px-10 lg:py-8">
      {mode === 'dark' ? <DayBoard /> : <SalesBoard />}
    </GlassScene>
  )
}

function DayBoard() {
  const user = useSession((s) => s.user)
  const [forecast, setForecast] = useState(false)
  const [hour, setHour] = useState(19)
  const revenue = useCountUp(38_420, 1600), payout = useCountUp(48_250, 1500)
  return (
    <div className="flex w-full max-w-[1260px] items-center gap-[18px]">
      <GlassPanel as="nav" aria-label="Main menu" className="hidden shrink-0 gap-1.5 rounded-[32px] p-[9px] lg:grid">
        {RAIL.map((n) => (
          <NavLink key={n.id} to={n.path} end aria-label={n.label} title={n.label} className={({ isActive }) => cn('grid size-[46px] place-items-center rounded-full transition-colors [&>svg]:size-5', isActive ? 'gs-fill shadow-accent' : 'text-fg-2 hover:bg-g2')}>{n.icon}</NavLink>
        ))}
      </GlassPanel>
      <GlassPanel as="div" variant="window" className="flex-1 p-3.5 sm:p-5 lg:p-6">
        <header className="mb-4 flex items-center gap-2.5 px-1 sm:mb-5 sm:px-0">
          <div className="min-w-0">
            <h1 className="text-[21px] font-medium tracking-tight sm:text-[27px]">Good evening, {user?.name.split(' ')[0]}</h1>
            <p className="text-[13px] text-fg-3 sm:text-[13.5px]">862 orders in the last 24 hours, with a peak at 7 pm</p>
          </div>
          <Controls />
        </header>
        <main className="gs-enter grid gap-3.5 sm:grid-cols-12 sm:grid-rows-[446px_300px_250px] lg:grid-rows-[292px_292px]">
          <Card className="sm:col-span-7 lg:col-span-4 lg:row-span-2" title="Monthly goal" sub="$432k of $502k" aside={<span className="flex items-center gap-2 text-[12.5px] text-fg-2"><label htmlFor="forecast">Forecast</label><Switch id="forecast" checked={forecast} onCheckedChange={setForecast} /></span>}>
            <Fit><SegmentGauge value={forecast ? GOAL.forecast : GOAL.reached} label={forecast ? 'expected by the 30th' : 'reached so far'} className={FIT} /></Fit>
            <div className="mt-3 grid gap-3.5">{SCALES.map((s) => <PointerScale key={s.label} {...s} />)}</div>
          </Card>
          <Card
            className="sm:order-3 sm:col-span-12 lg:order-none lg:col-span-5"
            title="Revenue today"
            sub={<span className="mt-1 flex items-center gap-2.5"><Big>{money(revenue)}</Big><Delta>+12.4%</Delta></span>}
            aside={<Legend now="Today" before="Yesterday" />}
          >
            <Fit><GlowLine values={REVENUE_TODAY} compare={REVENUE_YESTERDAY} labels={['8am', '11am', '2pm', '5pm', 'Now']} label="Revenue today against yesterday" className={FIT} /></Fit>
          </Card>
          <Card solid className="sm:order-4 sm:col-span-5 lg:order-none lg:col-span-3" title="Next payout" sub="Arrives tomorrow">
            <Big className="mt-2">{money(payout)}</Big>
            <Fit className="my-3"><PillBars values={PAYOUTS} max={60} label="Last seven payouts" className={FIT} /></Fit>
            <button type="button" onClick={() => toast('Your payout is on its way')} className="h-11 shrink-0 rounded-full bg-accent-fg text-[13.5px] font-medium text-accent transition-transform hover:scale-[1.02] active:scale-[.98] md:h-10">Get paid today</button>
          </Card>
          <Card className="sm:order-2 sm:col-span-5 lg:order-none lg:col-span-4" title="Orders by hour">
            <Fit><ClockChart values={ORDERS_BY_HOUR} hour={hour} onHourChange={setHour} label="Orders by hour" className={FIT} /></Fit>
          </Card>
          <Card className="sm:order-5 sm:col-span-7 lg:order-none lg:col-span-4" title="Team targets">
            <RingChart items={TARGETS} className="flex-1" />
          </Card>
        </main>
      </GlassPanel>
    </div>
  )
}

function SalesBoard() {
  const tenant = currentTenant(useTheme((s) => s.tenant))
  const [period, setPeriod] = useState<Period>('week')
  const [bar, setBar] = useState(PERIODS.week.best)
  const [slice, setSlice] = useState(0)
  const p = PERIODS[period]
  const revenue = useCountUp(p.revenue, 1300), orders = useCountUp(p.orders, 1300), average = useCountUp(p.average, 1300)
  const choose = (next: Period) => { setPeriod(next); setBar(PERIODS[next].best) }
  return (
    <GlassPanel as="div" variant="window" className="w-full max-w-[1260px] p-3.5 sm:p-5 lg:p-6">
      <header className="mb-4 flex items-center gap-2.5 sm:gap-3.5">
        <Link to="/" aria-label="Home" className="gs-fill grid size-11 shrink-0 place-items-center rounded-full shadow-accent"><Gem className="size-5" aria-hidden /></Link>
        <b className="truncate text-[19px] font-medium tracking-tight sm:text-[21px]">{tenant.name}</b>
        <nav aria-label="Main menu" className="ml-auto hidden rounded-full bg-g2 p-1 shadow-[inset_0_0_0_1px_var(--line)] lg:flex">
          {PILLS.map((n) => <NavLink key={n.id} to={n.path} end className={({ isActive }) => pill(isActive)}>{n.label}</NavLink>)}
        </nav>
        <Controls />
      </header>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
        <h1 className="text-[22px] font-medium tracking-tight sm:text-[27px]">Sales overview</h1>
        <div role="group" aria-label="Period" className="flex rounded-full bg-g2 p-1 shadow-[inset_0_0_0_1px_var(--line)]">
          {(['week', 'month', 'year'] as const).map((x) => <button key={x} type="button" aria-pressed={x === period} onClick={() => choose(x)} className={cn(pill(x === period), 'capitalize')}>{x}</button>)}
        </div>
      </div>
      <main className="gs-enter grid gap-3.5 sm:grid-cols-12 sm:grid-rows-[112px_300px_284px_250px] lg:grid-rows-[132px_316px_316px]">
        <Kpi solid title="Revenue" value={money(revenue)}><Delta className="lg:ml-0">+22%</Delta></Kpi>
        <Kpi title="Orders" value={Math.round(orders).toLocaleString('en-US')}><HatchBar value={p.filled} label={`${Math.round(p.filled * 100)}% of the orders expected`} className="ml-2 max-h-8 min-w-0 flex-1" /></Kpi>
        <Kpi title="Average order" value={money(average)}><Sparkline values={AVERAGE_TREND} label="Average order, going up" className="ml-2 max-h-10 min-w-0 flex-1" /></Kpi>
        <Card className="sm:col-span-12 lg:col-span-7" title="Sales" sub="Point at a bar for the total">
          <Fit><GlassBars data={p.sales} step={p.step} format={(v) => `$${v}k`} selected={bar} onSelect={setBar} label="Sales by period" className={FIT} /></Fit>
        </Card>
        <Card className="sm:col-span-12 lg:col-span-5" title="Where sales come from">
          <PieChart items={CHANNELS} selected={slice} onSelect={setSlice} label="Sales channels" className="flex-1" />
        </Card>
        <Card className="sm:col-span-5" title="Store health" aside={<Legend now="Now" before="Last month" />}>
          <Fit><RadarChart axes={HEALTH.axes} values={HEALTH.now} compare={HEALTH.before} label="Store health" className={FIT} /></Fit>
        </Card>
        <Card className="sm:col-span-7" title="Campaign return" sub="Spend across, revenue up. Bigger means more orders">
          <Fit><BubbleChart items={CAMPAIGNS} xTicks={[5, 10, 15, 20, 25]} yTicks={[0, 20, 40]} format={(v) => `$${v}k`} line="Break-even" label="Campaigns, spend to revenue" className={FIT} /></Fit>
        </Card>
      </main>
    </GlassPanel>
  )
}

/** Theme, appearance and who is signed in. The appearance button opens the other screen. */
function Controls() {
  const mode = useTheme((s) => s.mode)
  const toggleMode = useTheme((s) => s.toggleMode)
  const user = useSession((s) => s.user)
  return (
    <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-2.5">
      <ThemePicker />
      <button
        type="button"
        aria-label={mode === 'dark' ? 'Open the light screen' : 'Open the dark screen'}
        onClick={(e) => irisSwitch(e.currentTarget, () => { toggleMode(); window.scrollTo(0, 0) })}
        className="grid size-11 place-items-center rounded-full bg-g2 text-fg-2 shadow-[inset_0_0_0_1px_var(--line)] hover:bg-g3"
      >
        {mode === 'dark' ? <Sun className="size-[18px]" aria-hidden /> : <Moon className="size-[18px]" aria-hidden />}
      </button>
      <Link to="/profile" aria-label="My profile" className="gs-fill hidden size-11 place-items-center rounded-full text-sm font-semibold sm:grid">{initials(user?.name ?? '?')}</Link>
    </div>
  )
}

/** On large screens every row has a fixed height, so the chart fills what is left of its card. */
const FIT = 'sm:absolute sm:inset-0 sm:h-full'
const Fit = ({ className, children }: { className?: string; children: ReactNode }) => <div className={cn('relative mt-3 min-h-0 flex-1', className)}>{children}</div>

function Card({ title, sub, aside, solid, className, children }: { title: string; sub?: ReactNode; aside?: ReactNode; solid?: boolean; className?: string; children: ReactNode }) {
  return (
    <GlassPanel variant={solid ? 'solid' : 'card'} className={cn('flex flex-col p-[18px] lg:p-5', className)}>
      <div className="flex items-start justify-between gap-2.5">
        <div className="min-w-0"><h2 className="text-[15px] font-medium">{title}</h2>{sub && <div className="text-[12.5px] text-fg-3">{sub}</div>}</div>
        {aside}
      </div>
      {children}
    </GlassPanel>
  )
}

function Kpi({ title, value, solid, children }: { title: string; value: string; solid?: boolean; children: ReactNode }) {
  return (
    <GlassPanel variant={solid ? 'solid' : 'card'} className="flex min-h-[112px] flex-col justify-between p-[18px] sm:col-span-4 sm:min-h-0 lg:p-5">
      <h2 className="text-[15px] font-medium">{title}</h2>
      <div className="flex items-center gap-3"><Big>{value}</Big>{children}</div>
    </GlassPanel>
  )
}

const pill = (on: boolean) => cn('grid h-11 place-items-center rounded-full px-[15px] text-[13px] transition-colors md:h-[34px]', on ? 'gs-fill shadow-accent' : 'text-fg-2 hover:text-fg')
const Big = ({ className, children }: { className?: string; children: ReactNode }) => <b className={cn('text-[31px] leading-tight font-medium tracking-tight text-fg tabular-nums lg:text-[36px]', className)}>{children}</b>
const Delta = ({ className, children }: { className?: string; children: ReactNode }) => <span className={cn('rounded-full bg-g3 px-2 py-0.5 text-[12.5px] font-medium text-fg', className)}>{children}</span>
const Legend = ({ now, before }: { now: string; before: string }) => (
  <p className="flex shrink-0 items-center gap-2.5 text-[12.5px] text-fg-3"><span><Dot color="var(--c1)" />{now}</span><span><span aria-hidden className="mr-1.5 inline-block w-3.5 border-t-2 border-dashed border-fg-3 align-middle" />{before}</span></p>
)
