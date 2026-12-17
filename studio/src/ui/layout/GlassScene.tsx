import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from '../lib/cn'
import './GlassScene.css'

/** Full-screen scene in the theme color, for pages made of thick glass. Put `GlassPanel`s inside. */
export function GlassScene({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('gs min-h-dvh text-fg', className)}>
      <div className="gs-scene" aria-hidden />
      {children}
    </div>
  )
}

/** `window` holds the page, `card` goes inside it and `solid` is the one card in the theme color. */
export function GlassPanel({ variant = 'card', as: Tag = 'section', className, ...rest }: HTMLAttributes<HTMLElement> & { variant?: 'window' | 'card' | 'solid'; as?: 'section' | 'article' | 'nav' | 'div' }) {
  return <Tag className={cn('gs-panel', variant === 'window' ? 'gs-window rounded-[28px] sm:rounded-[36px]' : 'rounded-[24px]', variant === 'solid' && 'gs-solid', className)} {...rest} />
}
