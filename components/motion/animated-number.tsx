'use client'

import { animate, useInView, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'

// Counts up to `value` when scrolled into view (StatsStrip, hero dataset
// figures). Reduced-motion users get the final number instantly.
export function AnimatedNumber({
  value,
  duration = 1.4,
  className,
}: {
  value: number
  duration?: number
  className?: string
}) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '-40px' })
  const reduce = useReducedMotion()
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    if (!inView) return
    if (reduce) {
      setDisplay(value)
      return
    }
    const controls = animate(0, value, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => setDisplay(Math.round(latest)),
    })
    return () => controls.stop()
  }, [inView, value, duration, reduce])

  return (
    <>
      <span ref={ref} className={className} aria-hidden="true">
        {display.toLocaleString('en-IN')}
      </span>
      <span className="sr-only">{value.toLocaleString('en-IN')}</span>
    </>
  )
}
