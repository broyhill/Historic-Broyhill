import { Popover } from 'radix-ui'
import { Bot, CalendarClock, Repeat, Wallet } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button, cn } from '@/ui'

/** AI agent looking after each contact. One in five needs a decision from you. */
type Agent = { name: string; icon: ReactNode; idle: string; ask?: { title: string; lines: string[]; cta: string } }

const AGENTS: Agent[] = [
  { name: 'Qualification agent', icon: <Bot className="size-4" />, idle: 'Lead scored today, 08:12', ask: { title: 'Move to Qualified', lines: ['Replied to 3 emails and opened the proposal twice.', 'Matches the ICP: healthcare, 50–200 people.', 'Win probability goes from 10% to 30%.'], cta: 'Approve change' } },
  { name: 'Follow-up agent', icon: <CalendarClock className="size-4" />, idle: 'Next touch tomorrow, 10:00', ask: { title: 'Send the follow-up now', lines: ['No reply for 6 days after the demo.', 'Draft ready, in the tone of your last conversations.', 'Sent from your email, with you in copy.'], cta: 'Approve and send' } },
  { name: 'Renewal agent', icon: <Repeat className="size-4" />, idle: 'Contract renews in 42 days', ask: { title: 'Renew early', lines: ['Contract expires in 10 days.', 'Product usage is up 18% this quarter.', 'Proposal with a 6% increase and a 12-month term.'], cta: 'Approve proposal' } },
  { name: 'Billing agent', icon: <Wallet className="size-4" />, idle: 'Invoices up to date', ask: { title: 'Settle the overdue invoice', lines: ['A $3,920 invoice is 5 days overdue.', 'The customer asked to pay in 2 installments.', 'No interest, within policy.'], cta: 'Approve agreement' } },
]

function agentFor(index: number) {
  const agent = AGENTS[index % AGENTS.length]
  return { agent, waiting: index % 5 === 1 }
}

export function AgentCell({ index, name, approved, onApprove }: { index: number; name: string; approved: boolean; onApprove: () => void }) {
  const { agent, waiting } = agentFor(index)
  const head = (
    <span className="flex max-w-[176px] min-w-0 2xl:max-w-[230px] items-center gap-2">
      <span className={cn('grid size-7 shrink-0 place-items-center rounded-lg', waiting && !approved ? 'bg-warn/12 text-warn' : 'bg-g3 text-fg-2')} aria-hidden>{agent.icon}</span>
      <span className="min-w-0 text-left">
        <b className="block truncate text-[12.5px] font-medium">{agent.name}</b>
        <span className={cn('block truncate text-xs', waiting && !approved ? 'text-warn' : 'text-fg-3')}>
          {approved ? 'Approved by you just now' : waiting ? `Waiting for you · ${agent.ask!.title.toLowerCase()}` : agent.idle}
        </span>
      </span>
    </span>
  )
  if (!waiting || approved || !agent.ask) return head

  return (
    <Popover.Root>
      <Popover.Trigger asChild>
        <button type="button" className="-m-1 rounded-lg p-1 hover:bg-g2" aria-label={`${agent.name} is waiting for you on ${name}`}>{head}</button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content sideOffset={8} align="start" collisionPadding={12} className="pop z-50 w-[min(320px,calc(100vw-24px))] animate-pop-in rounded-2xl p-4">
          <p className="text-[11px] text-fg-3">{agent.name} · {name}</p>
          <b className="mt-0.5 block text-[15px] font-medium">{agent.ask.title}</b>
          <ul className="my-3 grid gap-1 text-[12.5px] text-fg-2">{agent.ask.lines.map((l) => <li key={l}>{l}</li>)}</ul>
          <div className="flex justify-end gap-2">
            <Popover.Close asChild><Button size="sm" variant="ghost">Not now</Button></Popover.Close>
            <Popover.Close asChild><Button size="sm" variant="primary" onClick={onApprove}>{agent.ask.cta}</Button></Popover.Close>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
