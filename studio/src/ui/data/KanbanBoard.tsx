import { useState, type ReactNode } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { cn } from '../lib/cn'

export type KanbanColumn = { id: string; title: string; color: string; meta?: ReactNode }

/**
 * Drag-and-drop board (mouse, touch and keyboard through dnd-kit).
 * On mobile each column takes 86% of the width and snaps while swiping.
 */
export function KanbanBoard<T>({
  columns,
  items,
  getId,
  getColumn,
  renderCard,
  onMove,
  footer,
}: {
  columns: KanbanColumn[]
  items: T[]
  getId: (item: T) => string
  getColumn: (item: T) => string
  renderCard: (item: T) => ReactNode
  onMove: (id: string, toColumn: string) => void
  footer?: (columnId: string) => ReactNode
}) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor),
  )
  const [dragging, setDragging] = useState<string | null>(null)
  const draggingItem = items.find((i) => getId(i) === dragging)

  const onDragEnd = (e: DragEndEvent) => {
    setDragging(null)
    if (e.over && e.active.id) onMove(String(e.active.id), String(e.over.id))
  }

  return (
    <DndContext sensors={sensors} onDragStart={(e) => setDragging(String(e.active.id))} onDragCancel={() => setDragging(null)} onDragEnd={onDragEnd}>
      <div className="grid snap-x snap-mandatory auto-cols-[86%] grid-flow-col items-start gap-3 overflow-x-auto pb-2 sm:auto-cols-[minmax(260px,1fr)] sm:snap-none">
        {columns.map((col) => {
          const list = items.filter((i) => getColumn(i) === col.id)
          return (
            <Column key={col.id} col={col} count={list.length} footer={footer?.(col.id)}>
              {list.map((it) => (
                <Card key={getId(it)} id={getId(it)} hidden={dragging === getId(it)}>
                  {renderCard(it)}
                </Card>
              ))}
              {!list.length && <div className="rounded-xl border-[1.5px] border-dashed border-out p-4 text-center text-xs text-fg-3">Drop an item here</div>}
            </Column>
          )
        })}
      </div>
      <DragOverlay dropAnimation={{ duration: 260, easing: 'cubic-bezier(.22,1,.36,1)' }}>
        {draggingItem ? <div className="glass rotate-2 rounded-[14px] p-3 shadow-pop">{renderCard(draggingItem)}</div> : null}
      </DragOverlay>
    </DndContext>
  )
}

function Column({ col, count, footer, children }: { col: KanbanColumn; count: number; footer?: ReactNode; children: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: col.id })
  return (
    <section
      ref={setNodeRef}
      aria-label={`Stage ${col.title}`}
      className={cn('glass flex min-h-[420px] snap-start flex-col rounded-card transition-[box-shadow,background-color] duration-200', isOver && 'bg-soft shadow-[inset_0_0_0_2px_var(--ac)]')}
    >
      <header className="border-b border-line p-3">
        <div className="mb-2.5 h-[3px] rounded" style={{ background: col.color }} />
        <div className="flex items-center justify-between">
          <b className="font-semibold">{col.title}</b>
          <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-g3 px-1.5 text-[10.5px] font-semibold text-fg-2">{count}</span>
        </div>
        {col.meta && <div className="mt-1 text-xs text-fg-3">{col.meta}</div>}
      </header>
      <div className="flex flex-1 flex-col gap-2 p-2.5">{children}</div>
      {footer && <div className="px-2.5 pb-2.5">{footer}</div>}
    </section>
  )
}

function Card({ id, hidden, children }: { id: string; hidden?: boolean; children: ReactNode }) {
  const { setNodeRef, attributes, listeners } = useDraggable({ id })
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      className={cn(
        'lift cursor-grab touch-manipulation rounded-[14px] border border-line bg-glass p-3 transition-[transform,box-shadow,opacity] duration-200 ease-[var(--ease-out-expo)] hover:-translate-y-[3px] hover:shadow-[0_18px_30px_-18px_rgb(0_0_0/.6)] active:cursor-grabbing animate-rise',
        hidden && 'opacity-30',
      )}
    >
      {children}
    </div>
  )
}
