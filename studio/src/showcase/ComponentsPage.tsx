import { useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Plus, Search, Settings, Trash2 } from 'lucide-react'
import {
  Avatar, Badge, BubbleChart, Button, CardHeader, CardWallet, Checkbox, ClockChart, Dialog, EmptyState, Field, FileUpload, GlassBars, GlassCard, GlowLine, IconButton, Input, Menu, Pagination,
  PaymentCard, PieChart, PointerScale, Progress, ProgressRing, RingChart, SegmentGauge, SegmentedControl, Select, Sheet, Skeleton, Slider, Stepper, Switch, Textarea, WarpCarousel, toast,
  type CardFinish, type FileUploadHandle,
} from '@/ui'
import { CAMPAIGNS, CHANNELS, GOAL, ORDERS_BY_HOUR, PERIODS, REVENUE_TODAY, REVENUE_YESTERDAY, SCALES, TARGETS } from '@/examples/boards/mocks'
import { METRIC_ITEMS } from '@/examples/carousel/mocks'
import { issuerLogo } from '@/examples/wallet/issuers'
import { INITIAL_WALLET } from '@/examples/wallet/mocks'
import { OWNERS, STATUSES } from '@/examples/mocks/data'

const CITIES = ['San Francisco', 'Los Angeles', 'Boston', 'Chicago', 'Portland', 'Denver', 'Seattle', 'Denver'].map((c) => ({ value: c, label: c }))
const CARD_FINISHES: CardFinish[] = ['accent', 'copper', 'graphite', 'sapphire', 'plum']
const STEPS = ['Details', 'Model', 'Tools', 'Prompt', 'Review']

/** Live gallery of the design system: use the theme picker at the top to see each tenant. */
export default function ComponentsPage() {
  const [walletOpen, setWalletOpen] = useState<string | null>('gold')
  const [seg, setSeg] = useState<'quarter' | 'half' | 'year'>('year')
  const [tab, setTab] = useState<'overview' | 'sales' | 'customers'>('overview')
  const [prio, setPrio] = useState('medium')
  const [status, setStatus] = useState('client')
  const [owner, setOwner] = useState('Helena Duarte')
  const [cities, setCities] = useState<string[]>(['San Francisco', 'Denver'])
  const [sw, setSw] = useState(true)
  const [ck, setCk] = useState(true)
  const [range, setRange] = useState(40)
  const [step, setStep] = useState(0)
  const [maxStep, setMaxStep] = useState(0)
  const [stepsDone, setStepsDone] = useState(false)
  const [page, setPage] = useState(3)
  const [per, setPer] = useState(10)
  const [dialog, setDialog] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [loading, setLoading] = useState(false)
  const [cardView, setCardView] = useState<'front' | 'back' | 'processing' | 'success'>('front')
  const [hour, setHour] = useState(19)
  const [bar, setBar] = useState(5)
  const [slice, setSlice] = useState(0)
  const uploadDemo = useRef<FileUploadHandle>(null)

  const goStep = (i: number) => { setStep(i); setMaxStep((m) => Math.max(m, i)) }

  return (
    <>
      <header className="stagger">
        <p className="text-[12.5px] text-fg-3">Glass design system</p>
        <h1 className="my-1 text-2xl font-medium tracking-tight sm:text-[32px]">Components</h1>
        <p className="max-w-2xl text-[13.5px] text-fg-2">Everything from <code>src/ui</code>, mobile first. Switch workspace theme, appearance and navigation with the multicolor button at the top.</p>
      </header>

      <Section n="01" title="Buttons">
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" icon={<Plus className="size-4" />}>Primary</Button>
          <Button>Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger" icon={<Trash2 className="size-4" />}>Delete</Button>
          <Button variant="primary" loading={loading} onClick={() => { setLoading(true); setTimeout(() => { setLoading(false); toast('Changes saved') }, 1500) }}>{loading ? 'Saving…' : 'Save'}</Button>
          <Button disabled>Disabled</Button>
          <IconButton label="Search" icon={<Search className="size-4" />} />
          <IconButton label="Add" variant="accent" round icon={<Plus className="size-4" />} />
          <IconButton label="Settings" badge={3} icon={<Settings className="size-4" />} />
        </div>
      </Section>

      <Section n="02" title="Selects" note="Simple, with status, with search and avatar, multiple">
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Priority"><Select value={prio} onChange={setPrio} options={[{ value: 'low', label: 'Low', description: 'No deadline' }, { value: 'medium', label: 'Medium', description: 'Within 3 days' }, { value: 'high', label: 'High', description: 'Reply today' }]} /></Field>
          <Field label="Status"><Select value={status} onChange={setStatus} options={STATUSES.map((s) => ({ value: s.value, label: s.label, color: s.color }))} /></Field>
          <Field label="Owner"><Select searchable value={owner} onChange={setOwner} options={OWNERS} searchPlaceholder="Search person…" /></Field>
          <Field label="Cities" hint={`${cities.length} selected`}><Select multiple searchable value={cities} onChange={setCities} options={CITIES} placeholder="Choose cities…" /></Field>
        </div>
      </Section>

      <Section n="03" title="Forms">
        <div className="grid gap-x-3.5 sm:grid-cols-2">
          <Field label="Name" required><Input placeholder="First and last name" /></Field>
          <Field label="Email" error="Enter a valid email."><Input type="email" defaultValue="helena@" /></Field>
          <Field label="Search"><Input type="search" icon={<Search className="size-4" />} placeholder="Search…" /></Field>
          <Field label="Notes"><Textarea placeholder="Context, next steps…" /></Field>
        </div>
        <div className="flex flex-wrap items-center gap-6">
          <label className="flex items-center gap-2.5 text-[13px]"><Switch checked={sw} onCheckedChange={setSw} label="Notifications" />Notifications</label>
          <label className="flex items-center gap-2.5 text-[13px]"><Checkbox checked={ck} onCheckedChange={setCk} label="I accept the terms" />I accept the terms</label>
          <div className="min-w-[200px] flex-1"><span className="text-xs text-fg-2">Probability: {range}%</span><Slider value={range} onChange={setRange} step={5} label="Probability" /></div>
        </div>
      </Section>

      <Section n="04" title="Navigation">
        <div className="flex flex-col gap-4">
          <SegmentedControl aria-label="Period" value={seg} onChange={setSeg} options={[{ value: 'quarter', label: 'Quarter' }, { value: 'half', label: '6 months' }, { value: 'year', label: 'Year' }]} />
          <SegmentedControl variant="tabs" aria-label="Tabs" value={tab} onChange={setTab} options={[{ value: 'overview', label: 'Overview' }, { value: 'sales', label: 'Sales' }, { value: 'customers', label: 'Customers' }]} />
          <Pagination page={page} pageSize={per} total={128} onPageChange={setPage} onPageSizeChange={(s) => { setPer(s); setPage(1) }} />
        </div>
      </Section>

      <Section n="05" title="Stepper" note="Current step with waves; completed steps filled; pending steps outlined" id="stepper">
        <Stepper steps={STEPS} current={step} completed={stepsDone} maxReached={maxStep} onStepClick={goStep} />
        <div className="flex justify-center gap-2">
          <Button size="sm" disabled={step === 0 || stepsDone} onClick={() => goStep(step - 1)}>Back</Button>
          <Button size="sm" variant="primary" disabled={stepsDone} onClick={() => (step < 4 ? goStep(step + 1) : setStepsDone(true))}>{step < 4 ? 'Next' : 'Finish'}</Button>
          <Button size="sm" variant="ghost" onClick={() => { setStep(0); setMaxStep(0); setStepsDone(false) }}>Restart</Button>
        </div>
      </Section>

      <Section n="06" title="Identity and feedback">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="success" live>Active</Badge>
          <Badge tone="warning">Needs attention</Badge>
          <Badge tone="danger">At risk</Badge>
          <Badge>Draft</Badge>
          <Badge tone="solid">New</Badge>
          <Badge dot="#8FB8F0">Lead</Badge>
          <Badge onRemove={() => toast('Filter removed')}>San Francisco</Badge>
          <Avatar name="Helena Duarte" size="lg" online />
          <Avatar name="Caio Menezes" />
          <Avatar name="Ada Fisher" size="sm" />
        </div>
        <div className="grid items-center gap-4 sm:grid-cols-3">
          <div className="flex items-center gap-3"><ProgressRing value={range} /><Progress value={range} className="flex-1" /></div>
          <div className="grid gap-2"><Skeleton className="h-3 w-3/4" /><Skeleton className="h-3 w-1/2" /></div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setDialog(true)}>Open dialog</Button>
            <Button size="sm" onClick={() => setSheet(true)}>Open panel</Button>
            <Button size="sm" onClick={() => toast('Done successfully')}>Toast</Button>
            <Menu trigger={<Button size="sm">Menu</Button>} items={[{ label: 'Edit', onSelect: () => toast('Edit') }, { label: 'Duplicate', onSelect: () => toast('Duplicate') }, 'separator', { label: 'Delete', danger: true, onSelect: () => toast('Delete') }]} />
          </div>
        </div>
        <GlassCard padding="sm" className="bg-g2"><EmptyState title="No contacts yet" description="Import a spreadsheet or create the first one." action={<Button size="sm" variant="primary">New contact</Button>} /></GlassCard>
      </Section>

      <Section n="07" title="File upload" note="The pill grows and the file follows the progress. Left: demo. Right: accepts a PDF or an image" id="upload">
        <div className="grid gap-3.5 md:grid-cols-2">
          <div className="grid gap-2.5">
            <FileUpload ref={uploadDemo} stage />
            <div className="flex justify-center gap-2">
              <Button size="sm" variant="primary" onClick={() => uploadDemo.current?.playDemo()}>Play</Button>
              <Button size="sm" variant="ghost" onClick={() => uploadDemo.current?.reset()}>Restart</Button>
            </div>
          </div>
          <FileUpload stage accept=".pdf,image/*" onDone={(f) => toast(`${f.name} uploaded`)} onReject={() => toast('Upload a PDF or an image')} />
        </div>
      </Section>

      <Section n="08" title="Payment card" note="Mirrors the form, flips on the CVV, pulses while processing and turns green when approved. Used on the Checkout page" id="cartao">
        <SegmentedControl aria-label="Card state" value={cardView} onChange={setCardView} options={[{ value: 'front', label: 'Front' }, { value: 'back', label: 'Back' }, { value: 'processing', label: 'Processing' }, { value: 'success', label: 'Approved' }]} />
        <div className="grid gap-8 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {CARD_FINISHES.map((f) => (
            <PaymentCard key={f} finish={f} number="4242 4242 4242 4242" name="Helena Duarte" expiry="12/30" cvv="123" flipped={cardView === 'back'} state={cardView === 'processing' || cardView === 'success' ? cardView : 'idle'} />
          ))}
        </div>
      </Section>

      <Section n="09" title="Carousel" note="WebGL: side cards turn to dust or fold like paper. Drag, use the arrow keys or click a side card" id="carousel">
        <WarpCarousel aria-label="Carousel example" items={METRIC_ITEMS} effect="fold" cardWidth={220} />
        <p className="text-center text-[12.5px] text-fg-3">Both effects and the card wallet live in <Link to="/carousel" className="text-ink hover:underline">Carousel</Link>.</p>
      </Section>

      <Section n="10" title="Wallet" note="Click a card to pull it out of the pocket, and again to put it back. Spring physics: any gesture interrupts the previous one" id="wallet">
        <CardWallet cards={INITIAL_WALLET} openId={walletOpen} onOpenChange={setWalletOpen} logoFor={issuerLogo} />
        <p className="text-center text-[12.5px] text-fg-3">Card identification from the first digits lives in <Link to="/wallet" className="text-ink hover:underline">Wallet</Link>.</p>
      </Section>

      <Section n="11" title="Glass charts" note="Colors follow the theme. Point at the clock and the bars, or use the arrow keys. Click a slice of the pie" id="charts">
        <div className="grid items-center gap-x-8 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
          <SegmentGauge value={GOAL.reached} label="reached so far" />
          <ClockChart values={ORDERS_BY_HOUR} hour={hour} onHourChange={setHour} label="Orders by hour" className="mx-auto max-w-[260px]" />
          <RingChart items={TARGETS} />
          <div className="grid gap-4">{SCALES.map((s) => <PointerScale key={s.label} {...s} />)}</div>
        </div>
        <div className="grid items-center gap-x-8 gap-y-7 lg:grid-cols-2">
          <GlassBars data={PERIODS.week.sales} step={5} format={(v) => `$${v}k`} selected={bar} onSelect={setBar} label="Sales by day" />
          <PieChart items={CHANNELS} selected={slice} onSelect={setSlice} label="Sales channels" />
          <GlowLine values={REVENUE_TODAY} compare={REVENUE_YESTERDAY} label="Revenue today against yesterday" />
          <BubbleChart items={CAMPAIGNS} xTicks={[5, 10, 15, 20, 25]} yTicks={[0, 20, 40]} format={(v) => `$${v}k`} line="Break-even" label="Campaigns, spend to revenue" />
        </div>
        <p className="text-center text-[12.5px] text-fg-3">All of them at work, on thick glass, in <Link to="/boards" className="text-ink hover:underline">Boards</Link>.</p>
      </Section>

      <Dialog open={dialog} onOpenChange={setDialog} title="Delete this deal?" description="It stays in the trash for 30 days." footer={<><Button onClick={() => setDialog(false)}>Cancel</Button><Button variant="danger" onClick={() => { setDialog(false); toast('Moved to trash') }}>Delete</Button></>}>
        <p className="text-[13.5px] text-fg-2">“Business plan · Palmera Group” will be removed from the pipeline.</p>
      </Dialog>
      <Sheet open={sheet} onOpenChange={setSheet} title="Filters" description="On mobile it becomes a bottom sheet" footer={<Button variant="primary" block onClick={() => { setSheet(false); toast('Filters applied') }}>Apply</Button>}>
        <Field label="Owner"><Select searchable value={owner} onChange={setOwner} options={OWNERS} /></Field>
        <Field label="Status"><Select value={status} onChange={setStatus} options={STATUSES.map((s) => ({ value: s.value, label: s.label, color: s.color }))} /></Field>
      </Sheet>
    </>
  )
}

function Section({ n, title, note, id, children }: { n: string; title: string; note?: string; id?: string; children: ReactNode }) {
  return (
    <GlassCard as="section" id={id} className="flex flex-col gap-4 animate-rise">
      <CardHeader title={<span className="flex items-baseline gap-2.5"><span className="text-xs font-semibold text-ink">{n}</span><span className="text-lg">{title}</span></span>} description={note} />
      {children}
    </GlassCard>
  )
}
