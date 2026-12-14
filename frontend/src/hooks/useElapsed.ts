import { useEffect, useState } from 'react'

export function useElapsed(startedAt: number, active: boolean): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!active) return
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [active])

  return Math.max(0, now - startedAt)
}
