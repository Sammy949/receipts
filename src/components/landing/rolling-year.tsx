"use client"

import { useEffect, useState } from "react"

/**
 * The year rolls up from 2008 (GitHub's first year) like a till display, landing as
 * the printer starts feeding, so the headline and the printer move together. Shows the final year without JS or
 * under reduced motion.
 */
export function RollingYear({ year }: { year: number }) {
  const [shown, setShown] = useState(year)
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const from = 2008
    const start = performance.now() + 150
    const duration = 1300
    let frame = 0
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / duration))
      const eased = 1 - Math.pow(1 - p, 3)
      setShown(Math.round(from + (year - from) * eased))
      if (p < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [year])
  return <span className="tabular-nums">{shown}</span>
}
