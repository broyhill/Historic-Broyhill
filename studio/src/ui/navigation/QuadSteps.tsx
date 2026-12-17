import { Check } from 'lucide-react'
import { cn } from '../lib/cn'
import { useSequence } from '../lib/useSequence'

export type QuadStep = { label: string; detail: string }

/**
 * Four steps in a 2 × 2 grid that light up in sequence (1 → 2 → 4 → 3, clockwise),
 * with a center badge that turns on when all of them finish. Clicking the badge replays the animation.
 */
export function QuadSteps({ steps, center = 'Live', enabled = true, run, onReplay }: {
  steps: [QuadStep, QuadStep, QuadStep, QuadStep]
  center?: string
  enabled?: boolean
  run?: unknown
  onReplay?: () => void
}) {
  const n = useSequence(5, { every: 850, delay: 500, enabled, run })
  // Clockwise order in the grid: top left (1), top right (2), bottom right (4), bottom left (3).
  const order = [0, 1, 3, 2]
  const live = n >= 5
  const corner = ['rounded-tl-[22px] rounded-br-md', 'rounded-tr-[22px] rounded-bl-md', 'rounded-bl-[22px] rounded-tr-md', 'rounded-br-[22px] rounded-tl-md']
  return (
    <div className="relative grid grid-cols-2 gap-2">
      {steps.map((s, i) => {
        const on = order.indexOf(i) < n
        const right = i % 2 === 1, bottom = i >= 2
        return (
          <div
            key={s.label}
            className={cn(
              'relative flex aspect-[1.15] flex-col justify-between overflow-hidden border p-3.5 transition-[background-color,border-color,box-shadow] duration-700 sm:p-4',
              corner[i],
              on ? 'border-accent/45 shadow-[inset_0_1px_0_rgb(255_255_255/.15)]' : 'border-line bg-g2',
              right && 'text-right',
            )}
            style={on ? { background: `radial-gradient(120% 90% at ${right ? '100%' : '0%'} ${bottom ? '100%' : '0%'}, color-mix(in srgb, var(--ac) ${i === 3 ? 22 : 34}%, transparent), color-mix(in srgb, var(--ac) 8%, var(--g2)))` } : undefined}
          >
            <div className={cn('flex items-start justify-between', right && 'flex-row-reverse', bottom && 'order-last items-end')}>
              <span className="text-[34px] leading-none font-extralight tabular-nums sm:text-[40px]">{i + 1}</span>
              <span className={cn('grid size-5 place-items-center rounded-full transition-[opacity,transform] duration-500', on ? 'scale-100 bg-accent text-accent-fg opacity-100' : 'scale-75 opacity-0')} aria-hidden><Check className="size-3" strokeWidth={3} /></span>
            </div>
            <div className={cn(bottom && 'order-first')}>
              <b className="block text-[13px] font-medium">{s.label}</b>
              <span className="block text-[11.5px] text-fg-2">{s.detail}</span>
            </div>
            <span className="sr-only">{on ? 'completed' : 'pending'}</span>
          </div>
        )
      })}
      <button
        type="button"
        onClick={onReplay}
        aria-label={live ? `${center}: replay the sequence` : 'Steps in progress'}
        className={cn(
          'absolute top-1/2 left-1/2 grid size-[74px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border text-[11.5px] backdrop-blur-md transition-[border-color,box-shadow,background-color] duration-700',
          live ? 'border-accent/60 bg-pop shadow-[0_0_0_6px_color-mix(in_srgb,var(--ac)_18%,transparent),0_0_34px_color-mix(in_srgb,var(--ac)_45%,transparent)]' : 'border-line bg-pop',
        )}
      >
        <span className="grid justify-items-center gap-0.5">
          <Check className={cn('size-4 transition-opacity duration-500', live ? 'opacity-100' : 'opacity-30')} aria-hidden />
          <span className={cn(!live && 'text-fg-3')}>{live ? center : `${Math.min(n, 4)}/4`}</span>
        </span>
      </button>
    </div>
  )
}
