/** BGOP / NC First brand mark. Follows the active theme accent. */
export function TwoFactoryMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 74 74" className={className} aria-hidden>
      <rect x="2" y="2" width="70" height="70" rx="18" fill="var(--ac)" />
      <path fill="var(--acTx)" d="M20 54 V20 h8 l18 22 V20 h8 v34 h-8 L28 32 v22 z" />
    </svg>
  )
}

export function MadeByTwoFactory() {
  return (
    <p className="flex items-center justify-center gap-2 text-xs text-fg-3">
      <TwoFactoryMark className="size-4" />
      <span><span className="text-fg-2">NC&nbsp;First</span> · BroyhillGOP</span>
    </p>
  )
}
