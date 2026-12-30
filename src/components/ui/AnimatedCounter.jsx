import { useEffect, useState } from 'react'
import { useInView } from '../../hooks/useInView'

// Counts up once to `end` and stops there. The number on screen is always the
// number that was passed in: no random start, no ticking past it, no reset.
// It starts out showing `end`, so the prerendered HTML carries the real number, not 0.
export default function AnimatedCounter({ end, suffix = '', prefix = '', duration = 2000, className = '' }) {
  const [count, setCount] = useState(end)
  const [ref, isVisible] = useInView()

  useEffect(() => {
    if (!isVisible) return

    const reduceMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduceMotion) {
      setCount(end)
      return
    }

    let frame
    const startTime = performance.now()
    const step = (now) => {
      const progress = Math.min((now - startTime) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setCount(progress < 1 ? Math.floor(eased * end) : end)
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [isVisible, end, duration])

  return (
    <span ref={ref} className={className}>
      {prefix}{count.toLocaleString()}{suffix}
    </span>
  )
}
