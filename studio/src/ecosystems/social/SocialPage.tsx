import { Megaphone, Plus } from 'lucide-react'
import { Badge, Button, GlassCard } from '@/ui'

/**
 * Social (W06 cannon · E19) — Cadence's social scheduler. Cadence's hero is a set of three.js stages;
 * rather than pull a 3D engine + physics into the shell, the scheduler signature is reproduced natively:
 * the client's week of scheduled posts, a "live now" network strip, and the publish queue. Fictional content.
 */

const NET = {
  x: { name: 'X', color: '#1d9bf0' },
  fb: { name: 'Facebook', color: '#4267B2' },
  ig: { name: 'Instagram', color: '#C13584' },
  yt: { name: 'YouTube', color: '#E0314D' },
} as const
type NetId = keyof typeof NET

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
type Post = { day: number; time: string; net: NetId; title: string; status: 'Published' | 'Scheduled' | 'In review' | 'Draft' | 'Needs approval' }
const POSTS: Post[] = [
  { day: 0, time: '09:00', net: 'x', title: 'Match deadline reminder', status: 'Published' },
  { day: 0, time: '17:30', net: 'fb', title: 'Volunteer spotlight', status: 'Published' },
  { day: 1, time: '12:00', net: 'ig', title: 'Rally reel · Asheville', status: 'Scheduled' },
  { day: 2, time: '08:30', net: 'yt', title: '60-sec: where we stand', status: 'In review' },
  { day: 2, time: '18:00', net: 'x', title: 'End-of-day ask', status: 'Scheduled' },
  { day: 3, time: '11:00', net: 'fb', title: 'Endorsement graphic', status: 'Needs approval' },
  { day: 3, time: '19:30', net: 'ig', title: 'Door-knock carousel', status: 'Draft' },
  { day: 4, time: '10:00', net: 'x', title: 'Weekly numbers', status: 'Scheduled' },
  { day: 5, time: '09:30', net: 'yt', title: 'Saturday GOTV', status: 'Scheduled' },
  { day: 6, time: '16:00', net: 'ig', title: 'Thank-you Sunday', status: 'Draft' },
]
const STATUS_TONE = { Published: 'success', Scheduled: 'solid', 'In review': 'warning', Draft: 'neutral', 'Needs approval': 'danger' } as const

const LIVE = [
  { net: 'ig' as NetId, title: 'Rally reel · Asheville', views: '18.4K', likes: '2,210', comments: '186' },
  { net: 'x' as NetId, title: 'Match deadline reminder', views: '42.1K', likes: '1,840', comments: '312' },
  { net: 'fb' as NetId, title: 'Volunteer spotlight', views: '9.7K', likes: '1,106', comments: '94' },
]

const QUEUE = [
  { when: 'Today 18:00', net: 'x' as NetId, caption: 'End-of-day ask — match ends at midnight', status: 'Scheduled', by: 'Mara Cole' },
  { when: 'Tue 12:00', net: 'ig' as NetId, caption: 'Rally reel · Asheville turnout', status: 'Scheduled', by: 'Rafe B.' },
  { when: 'Wed 08:30', net: 'yt' as NetId, caption: '60-second: where we stand this week', status: 'In review', by: 'Sana V.' },
  { when: 'Wed 11:00', net: 'fb' as NetId, caption: 'Endorsement graphic — Sheriff’s assoc.', status: 'Needs approval', by: 'Mara Cole' },
]

function Figure({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <GlassCard lift padding="sm">
      <p className="text-[11.5px] text-fg-3">{label}</p>
      <p className="tabular mt-0.5 text-[22px] font-semibold tracking-tight">{value}</p>
      <p className="mt-0.5 text-[11.5px] text-fg-2">{sub}</p>
    </GlassCard>
  )
}

export default function SocialPage() {
  return (
    <div className="grid gap-4">
      <header className="stagger flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12.5px] text-fg-3">W06 · Social · scheduler</p>
          <h1 className="my-1 text-2xl font-medium tracking-tight sm:text-[32px]">Social</h1>
          <p className="text-[13.5px] text-fg-2">This week · 10 posts across 4 networks · 2 waiting on approval</p>
        </div>
        <Button variant="primary" icon={<Plus className="size-4" />}>New post</Button>
      </header>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Figure label="Published this week" value="8" sub="+3 vs last week" />
        <Figure label="Reach" value="412K" sub="+18%" />
        <Figure label="Engagement rate" value="5.8%" sub="+0.6 pts" />
        <Figure label="Scheduled" value="6" sub="next out 18:00" />
      </div>

      {/* The week of posts — Cadence's hero, reproduced as a scheduler grid. */}
      <GlassCard padding="none" className="overflow-hidden">
        <div className="flex items-center justify-between px-4 pt-4 sm:px-[18px]">
          <h3 className="m-0 text-[14.5px] font-medium">The week</h3>
          <div className="flex items-center gap-3 text-[11.5px] text-fg-2">
            {Object.values(NET).map((n) => (
              <span key={n.name} className="flex items-center gap-1.5"><span className="size-2.5 rounded-full" style={{ background: n.color }} /> {n.name}</span>
            ))}
          </div>
        </div>
        <div className="mt-3 overflow-x-auto px-2 pb-3 sm:px-3">
          <div className="grid min-w-[760px] grid-cols-7 gap-2">
            {DAYS.map((d, di) => (
              <div key={d} className="min-w-0">
                <div className="mb-2 px-1 text-center text-[12px] font-medium text-fg-2">{d}</div>
                <div className="grid gap-2 rounded-card bg-g2/50 p-1.5" style={{ minHeight: 184 }}>
                  {POSTS.filter((p) => p.day === di).map((p, i) => {
                    const n = NET[p.net]
                    return (
                      <div key={i} className="rounded-[10px] border border-line bg-glass p-2 transition-transform hover:-translate-y-0.5" style={{ borderLeft: `3px solid ${n.color}` }}>
                        <div className="flex items-center justify-between">
                          <span className="tabular text-[11px] font-medium text-fg-2">{p.time}</span>
                          <span className="size-2 rounded-full" style={{ background: n.color }} />
                        </div>
                        <p className="mt-1 text-[12px] font-medium leading-tight">{p.title}</p>
                        <div className="mt-1.5">
                          <Badge tone={STATUS_TONE[p.status]} className="!h-5 !px-1.5 !text-[10px]">{p.status}</Badge>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </GlassCard>

      <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
        {/* Live now network strip */}
        <GlassCard>
          <h3 className="m-0 mb-3 text-[14.5px] font-medium">Live now</h3>
          <div className="grid gap-3">
            {LIVE.map((l) => {
              const n = NET[l.net]
              return (
                <div key={l.title} className="flex items-center gap-3 rounded-card border border-line p-2.5">
                  <div className="grid h-14 w-9 shrink-0 place-items-center rounded-[8px] text-[10px] font-semibold text-white" style={{ background: n.color }}>{n.name[0]}</div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium">{l.title}</p>
                    <p className="text-[11.5px] text-fg-3">{n.name}</p>
                    <div className="tabular mt-1 flex gap-3 text-[11.5px] text-fg-2">
                      <span>{l.views} views</span><span>{l.likes} likes</span><span>{l.comments} comments</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </GlassCard>

        {/* Queue */}
        <GlassCard padding="none">
          <div className="flex items-center gap-2 px-4 pt-4 sm:px-[18px]"><Megaphone className="size-4 text-[color:var(--ac)]" /><h3 className="m-0 text-[14.5px] font-medium">Queue</h3></div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[520px] border-collapse text-left">
              <thead>
                <tr className="border-y border-line text-[11.5px] uppercase tracking-wide text-fg-3">
                  <th className="py-2.5 pl-4 font-medium sm:pl-[18px]">When</th>
                  <th className="px-3 py-2.5 font-medium">Caption</th>
                  <th className="px-3 py-2.5 pr-4 font-medium sm:pr-[18px]">Status</th>
                </tr>
              </thead>
              <tbody>
                {QUEUE.map((q, i) => {
                  const n = NET[q.net]
                  return (
                    <tr key={i} className={`text-[13px] transition-colors hover:bg-g2 ${i < QUEUE.length - 1 ? 'border-b border-line' : ''}`}>
                      <td className="py-3 pl-4 sm:pl-[18px]"><div className="flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: n.color }} /><span className="tabular whitespace-nowrap font-medium">{q.when}</span></div></td>
                      <td className="px-3 py-3"><p className="max-w-[260px] truncate text-fg-2">{q.caption}</p><p className="text-[11px] text-fg-3">{n.name} · {q.by}</p></td>
                      <td className="py-3 pr-4 sm:pr-[18px]"><Badge tone={STATUS_TONE[q.status as keyof typeof STATUS_TONE]}>{q.status}</Badge></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </div>
    </div>
  )
}
