import { cn } from '../lib/cn'

export type AvatarTone = 'a' | 'b' | 'c' | 'd'

const tones: Record<AvatarTone, string> = {
  a: 'from-[#E2CDA8] to-[#8A6F4E]',
  b: 'from-[#A8D5E2] to-[#4E728A]',
  c: 'from-[#E2A8C3] to-[#8A4E6A]',
  d: 'from-[#C6E2A8] to-[#5E8A4E]',
}

const sizes = { xs: 'size-6 text-[9px]', sm: 'size-8 text-[11px]', md: 'size-9 text-xs', lg: 'size-14 text-base', xl: 'size-[72px] text-[22px]' }

export function initials(name: string) {
  return name.trim().split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase() || '?'
}

export function toneFor(name: string): AvatarTone {
  return (['a', 'b', 'c', 'd'] as const)[(name.charCodeAt(0) || 0) % 4]
}

export function Avatar({
  name,
  size = 'md',
  tone,
  online,
  className,
}: {
  name: string
  size?: keyof typeof sizes
  tone?: AvatarTone
  online?: boolean
  className?: string
}) {
  return (
    <span
      role="img"
      aria-label={name}
      className={cn(
        'relative grid shrink-0 place-items-center rounded-full bg-gradient-to-br font-semibold text-[#1A140C]',
        tones[tone ?? toneFor(name)],
        sizes[size],
        className,
      )}
    >
      {initials(name)}
      {online && <span className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-bg bg-[#4CC38A]" aria-hidden />}
    </span>
  )
}
