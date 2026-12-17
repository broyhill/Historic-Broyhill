import { cloneElement, isValidElement, useId, type ReactElement, type ReactNode } from 'react'
import { cn } from '../lib/cn'

type ControlProps = { id?: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }

/** Label + control + hint/error, with ids and aria wired automatically. */
export function Field({
  label,
  hint,
  error,
  required,
  className,
  children,
}: {
  label: ReactNode
  hint?: ReactNode
  error?: ReactNode
  required?: boolean
  className?: string
  children: ReactElement<ControlProps>
}) {
  const id = useId()
  const msgId = `${id}-msg`
  const control = isValidElement(children)
    ? cloneElement(children, {
        id: children.props.id ?? id,
        'aria-describedby': hint || error ? msgId : undefined,
        'aria-invalid': error ? true : undefined,
      })
    : children
  return (
    <div className={cn('mb-3.5 flex min-w-0 flex-col gap-1.5', className)}>
      <label htmlFor={children.props.id ?? id} className="text-xs text-fg-2">
        {label}
        {required && <span className="text-bad"> *</span>}
      </label>
      {control}
      {(error || hint) && (
        <span id={msgId} role={error ? 'alert' : undefined} className={cn('text-[11.5px]', error ? 'text-bad [animation:shake_.4s]' : 'text-fg-3')}>
          {error || hint}
        </span>
      )}
    </div>
  )
}
