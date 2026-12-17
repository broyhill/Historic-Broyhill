// PULSE rating instrument (E01) — n-of-10 ticks tinted by score, plus the boxed value.
// Reproduces Dealwren's score-tick motif in the BGOP palette: hot = crimson, warm = gold, cold = slate.

export function ScoreTicks({ score, of = 10, showValue = true, className = '' }: { score: number; of?: number; showValue?: boolean; className?: string }) {
  const tint = score >= 8 ? 'var(--ac)' : score >= 5 ? '#D98A2B' : '#8A94A8'
  return (
    <span className={`inline-flex items-center gap-2 ${className}`} aria-label={`PULSE ${score} of ${of}`}>
      <span className="flex items-end gap-[2px]">
        {Array.from({ length: of }).map((_, i) => (
          <span
            key={i}
            className="block w-[2.5px] rounded-full"
            style={{ height: 14, background: i < score ? tint : 'var(--line)', opacity: i < score ? 0.55 + (0.45 * (i + 1)) / score : 1 }}
          />
        ))}
      </span>
      {showValue && (
        <span className="tabular text-[12px] font-semibold text-fg-2">
          {score}/{of}
        </span>
      )}
    </span>
  )
}
