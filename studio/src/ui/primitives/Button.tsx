import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../lib/cn'
import { Spinner } from './Spinner'

export const buttonVariants = cva(
  'lift inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control border font-medium transition-[transform,background-color,box-shadow,filter] duration-200 ease-[var(--ease-out-expo)] hover:-translate-y-px active:scale-[.97] disabled:pointer-events-none disabled:opacity-45',
  {
    variants: {
      variant: {
        primary: 'border-transparent bg-accent text-accent-fg shadow-accent hover:brightness-105',
        secondary: 'border-line bg-g2 hover:bg-g3',
        ghost: 'border-transparent bg-transparent hover:bg-g2',
        danger: 'border-transparent bg-bad/15 text-bad hover:bg-bad/25',
      },
      size: {
        sm: 'h-10 px-3 text-xs sm:h-8',
        md: 'h-11 px-4 text-[13px] md:h-10',
        lg: 'h-12 px-5 text-sm',
      },
      block: { true: 'w-full' },
    },
    defaultVariants: { variant: 'secondary', size: 'md' },
  },
)

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & { loading?: boolean; icon?: ReactNode }

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, size, block, loading, icon, children, disabled, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size, block }), className)}
      {...rest}
    >
      {loading ? <Spinner /> : icon}
      {children}
    </button>
  )
})
