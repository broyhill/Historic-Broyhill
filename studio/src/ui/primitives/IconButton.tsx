import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '../lib/cn'

export type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'> & {
  /** Required: an icon-only button needs an accessible name. */
  label: string
  icon: ReactNode
  variant?: 'default' | 'ghost' | 'accent'
  size?: 'sm' | 'md'
  round?: boolean
  badge?: ReactNode
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, icon, variant = 'default', size = 'md', round, badge, className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'lift relative grid shrink-0 place-items-center border text-fg-2 transition-[transform,background-color,color] duration-200 hover:-translate-y-px hover:text-fg',
        size === 'md' ? 'size-11 rounded-control md:size-10' : 'size-10 rounded-[10px] md:size-8',
        round && 'rounded-full',
        variant === 'default' && 'border-line bg-g2 hover:bg-g3',
        variant === 'ghost' && 'border-transparent bg-transparent hover:bg-g2',
        variant === 'accent' && 'border-transparent bg-accent text-accent-fg hover:text-accent-fg',
        className,
      )}
      {...rest}
    >
      {icon}
      {badge != null && (
        <span className="absolute -top-1 -right-1 grid h-[17px] min-w-[17px] place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold text-accent-fg">
          {badge}
        </span>
      )}
    </button>
  )
})
