import { forwardRef, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react'
import { cn } from '../lib/cn'

export const controlClass =
  'w-full min-h-11 rounded-control border border-line bg-g2 px-3 text-sm text-fg outline-none transition-[border-color,box-shadow] duration-200 placeholder:text-fg-3 focus:border-accent focus:shadow-[0_0_0_4px_var(--soft)] aria-[invalid=true]:border-bad md:min-h-[42px]'

export type InputProps = InputHTMLAttributes<HTMLInputElement> & { icon?: ReactNode; trailing?: ReactNode }

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input({ icon, trailing, className, ...rest }, ref) {
  if (!icon && !trailing) return <input ref={ref} className={cn(controlClass, className)} {...rest} />
  return (
    <div className="relative min-w-0">
      {icon && <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-fg-3">{icon}</span>}
      <input ref={ref} className={cn(controlClass, icon && 'pl-9', trailing && 'pr-11', className)} {...rest} />
      {trailing && <span className="absolute top-1/2 right-1.5 -translate-y-1/2">{trailing}</span>}
    </div>
  )
})

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(function Textarea(
  { className, ...rest },
  ref,
) {
  return <textarea ref={ref} className={cn(controlClass, 'min-h-[88px] resize-y py-2.5', className)} {...rest} />
})
