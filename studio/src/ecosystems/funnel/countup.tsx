'use client'

import { animate } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { useReducedMotion } from './reduced-motion'

type CountUpProps = {
  value: number
  delay?: number
  duration?: number
  format?: (v: number) => string
  className?: string
  from?: number
}

/** A number that rolls to its value on entrance, then eases to each new value. Ported from Dealflow. */
export function CountUp({ value, delay = 0, duration = 1.3, format = (v) => Math.round(v).toLocaleString('en-US'), className, from = 0 }: CountUpProps) {
  const reduce = useReducedMotion()
  const current = useRef(reduce ? value : from)
  const [display, setDisplay] = useState(reduce ? value : from)
  const first = useRef(true)

  useEffect(() => {
    if (reduce) {
      current.current = value
      setDisplay(value)
      return
    }
    const controls = animate(current.current, value, {
      duration: first.current ? duration : 0.8,
      delay: first.current ? delay : 0,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        current.current = v
        setDisplay(v)
      },
    })
    first.current = false
    return () => controls.stop()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduce])

  return (
    <span className={`tabular ${className ?? ''}`} suppressHydrationWarning>
      {format(display)}
    </span>
  )
}
