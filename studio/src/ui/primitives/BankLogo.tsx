import { useState } from 'react'
import { Landmark } from 'lucide-react'
import { cn } from '../lib/cn'

const SIZES = { xs: 'size-6 rounded-md [&_img]:size-[18px] [&_svg]:size-3.5', sm: 'size-8 rounded-lg [&_img]:size-6 [&_svg]:size-4', md: 'size-11 rounded-xl [&_img]:size-8 [&_svg]:size-5' }

/**
 * Bank logo on a white square (most official artwork is dark and would vanish on the dark theme).
 * Without `src`, or if the image fails, it shows the default bank icon.
 */
export function BankLogo({ src, name, size = 'md', className }: { src?: string | null; name: string; size?: keyof typeof SIZES; className?: string }) {
  const [failed, setFailed] = useState(false)
  const has = !!src && !failed
  return (
    <span
      className={cn(
        'grid shrink-0 place-items-center',
        SIZES[size],
        has ? 'bg-white shadow-[inset_0_0_0_1px_rgb(0_0_0/.06)]' : 'bg-g3 text-fg-2 shadow-[inset_0_0_0_1px_var(--line)]',
        className,
      )}
    >
      {has ? <img src={src} alt={`Logo ${name}`} loading="lazy" decoding="async" className="object-contain" onError={() => setFailed(true)} /> : <Landmark aria-label={`${name} (no logo)`} strokeWidth={1.7} />}
    </span>
  )
}
