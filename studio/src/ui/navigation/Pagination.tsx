import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react'
import { cn } from '../lib/cn'
import { Select } from '../forms/Select'

function pagesFor(page: number, count: number): (number | 'gap')[] {
  if (count <= 7) return Array.from({ length: count }, (_, i) => i + 1)
  const out: (number | 'gap')[] = [1]
  const a = Math.max(2, page - 1)
  const b = Math.min(count - 1, page + 1)
  if (a > 2) out.push('gap')
  for (let i = a; i <= b; i++) out.push(i)
  if (b < count - 1) out.push('gap')
  out.push(count)
  return out
}

/** Pagination with "per page", numbers with ellipses, first/last and "go to". */
export function Pagination({
  page,
  pageSize,
  total,
  onPageChange,
  onPageSizeChange,
  pageSizes = [10, 25, 50, 100],
}: {
  page: number
  pageSize: number
  total: number
  onPageChange: (p: number) => void
  onPageSizeChange?: (s: number) => void
  pageSizes?: number[]
}) {
  const count = Math.max(1, Math.ceil(total / pageSize))
  const from = total ? (page - 1) * pageSize + 1 : 0
  const to = Math.min(total, page * pageSize)
  const btn = 'grid min-w-10 h-10 place-items-center rounded-[10px] px-1.5 text-[13px] text-fg-2 transition-colors hover:bg-g3 disabled:opacity-35 disabled:hover:bg-transparent md:h-[34px] md:min-w-[34px]'
  return (
    <div className="mt-3.5 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2.5 text-[12.5px] text-fg-2">
        <span>
          Showing <b className="font-medium text-fg">{from}–{to}</b> of {total}
        </span>
        {onPageSizeChange && (
          <>
            <span aria-hidden>·</span>
            <span>Per page</span>
            <div className="w-[86px]">
              <Select size="sm" aria-label="Records per page" value={String(pageSize)} onChange={(v) => onPageSizeChange(Number(v))} options={pageSizes.map((n) => ({ value: String(n), label: String(n) }))} />
            </div>
          </>
        )}
      </div>
      <nav aria-label="Pagination" className="flex flex-wrap items-center justify-center gap-1">
        <button type="button" className={btn} onClick={() => onPageChange(1)} disabled={page <= 1} aria-label="First page"><ChevronsLeft className="size-4" /></button>
        <button type="button" className={btn} onClick={() => onPageChange(page - 1)} disabled={page <= 1} aria-label="Previous page"><ChevronLeft className="size-4" /></button>
        {pagesFor(page, count).map((p, i) =>
          p === 'gap' ? (
            <span key={`g${i}`} className="min-w-6 text-center text-fg-3" aria-hidden>…</span>
          ) : (
            <button key={p} type="button" onClick={() => onPageChange(p)} aria-current={p === page ? 'page' : undefined} aria-label={`Page ${p}`} className={cn(btn, p === page && 'bg-accent font-semibold text-accent-fg hover:bg-accent')}>
              {p}
            </button>
          ),
        )}
        <button type="button" className={btn} onClick={() => onPageChange(page + 1)} disabled={page >= count} aria-label="Next page"><ChevronRight className="size-4" /></button>
        <button type="button" className={btn} onClick={() => onPageChange(count)} disabled={page >= count} aria-label="Last page"><ChevronsRight className="size-4" /></button>
        <label className="ml-2 flex items-center gap-1.5 text-xs text-fg-3">
          Go to
          <input
            inputMode="numeric"
            placeholder={String(page)}
            className="h-10 w-14 rounded-[10px] border border-line bg-g2 text-center text-[13px] text-fg outline-none focus:border-accent md:h-[34px]"
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return
              const n = Number((e.target as HTMLInputElement).value)
              if (n >= 1 && n <= count) { onPageChange(n); (e.target as HTMLInputElement).value = '' }
            }}
          />
        </label>
      </nav>
    </div>
  )
}
