'use client'

import { useEffect, useState, type RefObject } from 'react'

export function ReadingProgress({ content }: { content: RefObject<HTMLElement | null> }) {
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    let raf = 0
    const compute = () => {
      raf = 0
      const el = content.current
      if (!el) return
      const rect = el.getBoundingClientRect()
      const total = Math.max(1, el.offsetHeight - window.innerHeight * 0.65)
      const scrolled = Math.max(0, 96 - rect.top)
      setProgress(Math.min(1, scrolled / total))
    }
    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(compute)
    }
    compute()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule, { passive: true })
    return () => {
      if (raf) window.cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [content])

  return (
    <div
      aria-hidden="true"
      data-reading-progress
      className="pointer-events-none fixed left-0 right-0 z-[29] h-[2px] bg-transparent"
      style={{ top: 'calc(var(--header-h) + env(safe-area-inset-top, 0px))' }}
    >
      <div
        className="h-full origin-left bg-[var(--accent)] transition-[transform] duration-75 ease-out motion-reduce:transition-none"
        style={{ transform: `scaleX(${progress.toFixed(4)})` }}
      />
    </div>
  )
}
