import { useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from 'react'

const LEAD = 'cubic-bezier(.33,1,.68,1)' // power3.out — the leading edge goes first
const TRAIL = 'cubic-bezier(.65,0,.35,1)' // power3.inOut — the trailing edge catches up

/**
 * Glass sliding pill: stretches towards its destination.
 * Mark the active item with `data-pill-active="true"` inside the container (which must be `position: relative`).
 */
export function useSlidingPill(
  container: RefObject<HTMLElement | null>,
  activeKey: unknown,
  axis: 'x' | 'y' = 'x',
): CSSProperties {
  const [style, setStyle] = useState<CSSProperties>({ opacity: 0 })
  const prev = useRef<number | null>(null)

  useLayoutEffect(() => {
    const root = container.current
    if (!root) return
    const measure = () => {
      const el = root.querySelector<HTMLElement>('[data-pill-active="true"]')
      if (!el) {
        setStyle((s) => ({ ...s, opacity: 0 }))
        return
      }
      const total = axis === 'y' ? root.clientHeight : root.clientWidth
      const start = axis === 'y' ? el.offsetTop : el.offsetLeft
      const size = axis === 'y' ? el.offsetHeight : el.offsetWidth
      const [a, b] = axis === 'y' ? (['top', 'bottom'] as const) : (['left', 'right'] as const)
      const first = prev.current === null
      const forward = first || start >= (prev.current ?? 0)
      const lead = forward ? b : a
      const trail = forward ? a : b
      prev.current = start
      setStyle({
        [a]: start,
        [b]: total - start - size,
        opacity: 1,
        transition: first ? 'none' : `${lead} .36s ${LEAD}, ${trail} .55s ${TRAIL}, opacity .2s`,
      })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(root)
    return () => ro.disconnect()
  }, [container, activeKey, axis])

  return style
}
