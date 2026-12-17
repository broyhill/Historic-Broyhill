import { Check } from 'lucide-react'
import { cn } from '../lib/cn'

export function Switch({
  checked,
  onCheckedChange,
  label,
  disabled,
  id,
}: {
  checked: boolean
  onCheckedChange: (v: boolean) => void
  /** Accessible name when there is no visible <label> linked by id. */
  label?: string
  disabled?: boolean
  id?: string
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'relative h-7 w-[46px] shrink-0 rounded-full border transition-colors duration-300 disabled:opacity-45 md:h-[23px] md:w-10',
        checked ? 'border-transparent bg-accent' : 'border-line bg-g3',
      )}
    >
      <span
        className={cn(
          'absolute top-0.5 left-0.5 size-[22px] rounded-full bg-white shadow-[0_2px_6px_rgb(0_0_0/.3)] transition-transform duration-[380ms] ease-[var(--ease-spring)] md:size-[17px]',
          checked && 'translate-x-[18px] md:translate-x-[17px]',
        )}
      />
    </button>
  )
}

export function Checkbox({
  checked,
  onCheckedChange,
  label,
  id,
}: {
  checked: boolean
  onCheckedChange: (v: boolean) => void
  label: string
  id?: string
}) {
  return (
    <button
      id={id}
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'grid size-6 shrink-0 place-items-center rounded-[7px] border-[1.5px] transition-[background-color,border-color,transform] duration-200 hover:scale-105 md:size-[22px]',
        checked ? 'border-accent bg-accent text-accent-fg' : 'border-out',
      )}
    >
      {checked && <Check className="size-3.5 [stroke-dasharray:40] [animation:draw_.35s_both]" strokeWidth={3} aria-hidden />}
    </button>
  )
}
