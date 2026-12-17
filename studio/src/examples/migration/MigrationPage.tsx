import { useState, type ReactNode } from 'react'
import { ArrowRight, Building2, CalendarClock, Check, CircleDollarSign, RotateCcw, Users } from 'lucide-react'
import { Badge, Button, FieldMapper, GlassCard, MergeCard, QuadSteps, ScanList, WaveChart, cn, toast, useCountUp, useInView, useSequence } from '@/ui'

/**
 * Migration from another CRM in 4 steps: inventory, AI mapping, duplicate merging
 * and moving in waves with both systems live. Each card animates when it enters the screen.
 */
export default function MigrationPage() {
  const [run, setRun] = useState(0)
  const replay = () => setRun((r) => r + 1)

  return (
    <>
      <header className="stagger flex flex-wrap items-end justify-between gap-5">
        <div className="max-w-2xl">
          <p className="flex items-center gap-2 text-[12.5px] text-fg-3"><Badge>CRM migration</Badge>Salesforce → TwoFactory CRM</p>
          <h1 className="my-2 text-[30px] leading-[1.05] font-medium tracking-tight sm:text-[44px]">Bring every record.<span className="block text-fg-3">Without losing one.</span></h1>
        </div>
        <div className="grid w-full gap-3 sm:w-auto sm:max-w-sm">
          <p className="text-[13px] text-fg-2">The AI maps every field, merges duplicates and moves records in waves, with both CRMs live. On Monday your team signs in and everything is there.</p>
          <div className="flex flex-wrap gap-2">
            <Button className="flex-1 sm:flex-none" variant="primary" onClick={() => toast('Migration call booked for tomorrow, 10:00')}>Schedule migration</Button>
            <Button className="flex-1 sm:flex-none" icon={<RotateCcw className="size-4" />} onClick={replay}>Replay animation</Button>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
        <Bento title={<>Your whole CRM,<br />measured in minutes.</>} text="Connects read-only and counts every object before anyone writes a script." tint>
          {(seen) => (
            <ScanList
              enabled={seen}
              run={run}
              totalLabel={(t) => `${(t / 1e6).toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}M records found`}
              totalHint="Ready to map"
              action={<Button size="sm" onClick={() => toast('Opening the field mapping')}>Map <ArrowRight className="size-3.5" /></Button>}
              items={[
                { label: 'Companies', count: 48210, icon: <Building2 /> },
                { label: 'Contacts', count: 1180000, icon: <Users /> },
                { label: 'Deals', count: 86400, icon: <CircleDollarSign /> },
                { label: 'Activities', count: 1080000, icon: <CalendarClock /> },
              ]}
            />
          )}
        </Bento>

        <Bento title={<>Fields mapped by AI,<br />checked by you.</>} text="Every field gets a destination and a confidence score. The uncertain ones wait for you.">
          {(seen) => (
            <FieldMapper
              enabled={seen}
              run={run}
              source="Salesforce"
              target="TwoFactory CRM"
              targets={['Account owner', 'Annual revenue', 'Lead source', 'Region']}
              links={[
                { from: 'Acct_Owner__c', to: 'Account owner', confidence: 99 },
                { from: 'Lead_Src_2__c', to: 'Lead source', confidence: 97 },
                { from: 'Region_Old__c', to: 'Region', confidence: 62 },
                { from: 'ARR_Calc__c', to: 'Annual revenue', confidence: 94 },
              ]}
              footer={<div className="flex items-center justify-between gap-3"><span><b className="font-medium text-fg">212</b> of 214 fields mapped</span><button type="button" onClick={() => toast('2 fields waiting for review')} className="inline-flex items-center gap-1 text-warn hover:underline">2 to review <ArrowRight className="size-3.5" /></button></div>}
            />
          )}
        </Bento>

        <Bento title={<>Duplicates merged<br />before you move.</>} text="Three records of the same buyer become one, with the latest job title, email and owner." className="md:col-span-2 lg:col-span-1">
          {(seen) => (
            <MergeCard
              enabled={seen}
              run={run}
              name="Dana Reyes"
              lines={['VP of Operations', 'Halden Logistics']}
              count={3}
              rules={['Latest job title', 'Verified email', 'Owner kept']}
              footer={<Badge className="h-8 gap-2 border border-line bg-g2 px-3"><span className="grid size-4 place-items-center rounded-full bg-accent text-accent-fg"><Check className="size-2.5" strokeWidth={3} /></span>18,406 duplicates merged</Badge>}
            />
          )}
        </Bento>

        <Bento title={<>Both CRMs live<br />all the time.</>} text="Records move in waves and are checked on arrival. No weekend freeze." className="md:col-span-2">
          {(seen) => <Migration seen={seen} run={run} />}
        </Bento>

        <Bento title={<>Live in 7 to 10 days,<br />not in a quarter.</>} text="Each step lights up here. On cutover day, every record is already waiting." className="md:col-span-2 lg:col-span-1">
          {(seen) => (
            <QuadSteps
              enabled={seen}
              run={run}
              onReplay={replay}
              steps={[
                { label: 'Inventory', detail: '2.4M records' },
                { label: 'Map', detail: '214 fields' },
                { label: 'Merge', detail: '18,406 merged' },
                { label: 'Migrate', detail: '0 min downtime' },
              ]}
            />
          )}
        </Bento>
      </div>
    </>
  )
}

function Bento({ title, text, children, className, tint }: { title: ReactNode; text: string; children: (seen: boolean) => ReactNode; className?: string; tint?: boolean }) {
  const [ref, seen] = useInView<HTMLDivElement>(0.5)
  return (
    <GlassCard className={cn('overflow-hidden p-5 sm:p-6', className)} style={tint ? { backgroundImage: 'radial-gradient(120% 70% at 0% 100%, color-mix(in srgb, var(--ac) 22%, transparent), transparent 70%)' } : undefined}>
      <div ref={ref}>
        <h2 className="m-0 text-[19px] leading-tight font-medium tracking-tight">{title}</h2>
        <p className="mt-2 mb-5 max-w-sm text-[12.5px] text-fg-2">{text}</p>
        {children(seen)}
      </div>
    </GlassCard>
  )
}

const OBJECTS = ['Companies', 'Contacts', 'Deals', 'Activities']
const MOVED = [8, 14, 22, 18, 28, 21, 31, 24, 33, 26, 35.4, 30]
const PLAN = [10, 13, 17, 19, 21, 23, 24, 26, 27, 28, 29, 30]

function Migration({ seen, run }: { seen: boolean; run: number }) {
  const mi = useCountUp(seen ? 2.4 : 0, 2200, run)
  const checked = useCountUp(seen ? 98 : 0, 2200, run)
  const bars = useSequence(OBJECTS.length, { every: 520, delay: 400, enabled: seen, run })
  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)]">
      <div className="flex flex-col justify-end">
        <div className="flex items-start gap-1.5">
          <span className="text-[64px] leading-none font-extralight tracking-tight tabular-nums sm:text-[76px]">{mi.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span>
          <span className="mt-2 text-lg font-light text-fg-2">million</span>
        </div>
        <p className="mt-1 text-xs text-fg-2">records moved to the new CRM</p>
        <div className="mt-4 flex gap-6">
          <div><b className="block text-[17px] font-normal">0 min</b><span className="text-[11px] text-fg-3">downtime</span></div>
          <div><b className="block text-[17px] font-normal tabular-nums">{Math.round(checked)}%</b><span className="text-[11px] text-fg-3">checked on arrival</span></div>
        </div>
        <div className="mt-5 grid grid-cols-4 gap-2">
          {OBJECTS.map((o, i) => (
            <div key={o}>
              <div className="h-0.5 overflow-hidden rounded bg-line"><i className="block h-full bg-fg transition-[width] duration-500 ease-[var(--ease-out-expo)]" style={{ width: i < bars ? '100%' : '0%' }} /></div>
              <span className={cn('mt-2 block truncate text-[11px] transition-colors duration-500', i < bars ? 'text-fg' : 'text-fg-3')}>{o}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-2xl border border-line bg-g2 p-4">
        <div className="mb-3 flex justify-between text-[12px]"><b className="font-medium">Migration</b><span className="text-fg-3">Nov 16–20</span></div>
        <p className="mb-2 text-[11.5px] text-fg-3">Records per hour</p>
        <WaveChart enabled={seen} run={run} values={MOVED} planned={PLAN} max={40} yTicks={['40k', '30k', '20k', '10k', '0']} xLabels={['Mon', 'Tue', 'Wed', 'Thu', 'Fri']} label="Records moved per hour from Monday to Friday, peaking at 35.4k per hour, above plan" />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-fg-3">
          <span className="flex gap-4"><span className="flex items-center gap-1.5"><i className="h-px w-4 bg-fg" />Moved</span><span className="flex items-center gap-1.5"><i className="w-4 border-t border-dashed border-fg-3" />Planned</span></span>
          <span>Peak <b className="font-medium text-fg">35.4k</b>/h</span>
        </div>
      </div>
    </div>
  )
}
