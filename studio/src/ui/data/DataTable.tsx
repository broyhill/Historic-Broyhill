import type { ReactNode } from 'react'
import { ArrowDown, ArrowUp } from 'lucide-react'
import { cn } from '../lib/cn'
import { Checkbox } from '../forms/Switch'

export type Column<T> = {
  key: string
  header: ReactNode
  cell: (row: T) => ReactNode
  sortable?: boolean
  align?: 'left' | 'right'
  width?: string
  /** Hides the column below this breakpoint (mobile first: show the essentials). */
  hideBelow?: 'sm' | 'md' | 'lg' | 'xl' | '2xl'
}

export type SortState = { key: string; dir: 'asc' | 'desc' } | null

const hide = { sm: 'max-sm:hidden', md: 'max-md:hidden', lg: 'max-lg:hidden', xl: 'max-xl:hidden', '2xl': 'max-2xl:hidden' }

/** Table with sorting, selection and horizontal scroll. Data logic stays outside (server or TanStack Query). */
export function DataTable<T>({
  columns,
  rows,
  getId,
  sort,
  onSortChange,
  selected,
  onSelectedChange,
  caption,
}: {
  columns: Column<T>[]
  rows: T[]
  getId: (row: T) => string
  sort?: SortState
  onSortChange?: (s: SortState) => void
  selected?: string[]
  onSelectedChange?: (ids: string[]) => void
  caption: string
}) {
  const ids = rows.map(getId)
  const allOn = !!selected && ids.length > 0 && ids.every((id) => selected.includes(id))
  const toggleAll = () => onSelectedChange?.(allOn ? selected!.filter((id) => !ids.includes(id)) : [...new Set([...(selected ?? []), ...ids])])

  return (
    <div className="relative overflow-x-auto rounded-[14px] border border-line">
      <table className="w-full border-collapse text-[13px]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {selected && (
              <th className="w-11 border-b border-line bg-g2 px-3 py-2.5">
                <Checkbox checked={allOn} onCheckedChange={toggleAll} label="Select all on this page" />
              </th>
            )}
            {columns.map((c) => {
              const active = sort?.key === c.key
              return (
                <th
                  key={c.key}
                  scope="col"
                  aria-sort={active ? (sort!.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                  className={cn('border-b border-line bg-g2 px-3 py-2.5 text-xs font-medium whitespace-nowrap text-fg-3', c.align === 'right' ? 'text-right' : 'text-left', c.hideBelow && hide[c.hideBelow])}
                  style={c.width ? { width: c.width } : undefined}
                >
                  {c.sortable && onSortChange ? (
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 hover:text-fg"
                      onClick={() => onSortChange(active && sort!.dir === 'asc' ? { key: c.key, dir: 'desc' } : { key: c.key, dir: 'asc' })}
                    >
                      {c.header}
                      {active && (sort!.dir === 'asc' ? <ArrowUp className="size-3" aria-hidden /> : <ArrowDown className="size-3" aria-hidden />)}
                    </button>
                  ) : (
                    c.header
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const id = getId(r)
            const on = !!selected?.includes(id)
            return (
              <tr key={id} className={cn('animate-fade-in transition-colors hover:bg-g2', on && 'bg-soft hover:bg-soft')}>
                {selected && (
                  <td className="border-b border-line px-3 py-2">
                    <Checkbox checked={on} onCheckedChange={() => onSelectedChange?.(on ? selected.filter((x) => x !== id) : [...selected, id])} label="Select row" />
                  </td>
                )}
                {columns.map((c) => (
                  <td key={c.key} className={cn('border-b border-line px-3 py-2 whitespace-nowrap', c.align === 'right' && 'text-right tabular-nums', c.hideBelow && hide[c.hideBelow])}>
                    {c.cell(r)}
                  </td>
                ))}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
