import { flushSync } from 'react-dom'

/**
 * Runs `change` and reveals the new screen in a circle that opens from `origin`.
 * Browsers without View Transitions, and people who prefer less motion, get the change right away.
 */
export function irisSwitch(origin: Element, change: () => void) {
  if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return change()
  const r = origin.getBoundingClientRect()
  const at = `${r.x + r.width / 2}px ${r.y + r.height / 2}px`
  document.documentElement.classList.add('iris')
  const transition = document.startViewTransition(() => flushSync(change))
  const end = () => document.documentElement.classList.remove('iris')
  transition.finished.then(end, end)
  transition.ready.then(
    () => document.documentElement.animate(
      { clipPath: [`circle(0 at ${at})`, `circle(${Math.hypot(innerWidth, innerHeight) * 1.05}px at ${at})`] },
      { duration: 1000, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' },
    ),
    () => {},
  )
}
