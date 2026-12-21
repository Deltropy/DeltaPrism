
import { useEffect, useRef } from 'react'
import { usePrism } from './sdk'
import { createArgusConstellation } from './argus-constellation'

const clamp = (value: number) => Math.min(1, Math.max(0, value))

export function ArgusScrollStage({ zh }: { zh: boolean }) {
  const { resolvedTheme } = usePrism()
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    const pin = canvas?.parentElement
    if (!stage || !canvas || !pin) return
    const ctx = canvas.getContext('2d')
    const draw = ctx && createArgusConstellation(ctx)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let frame = 0
    let visible = false
    let last = -1
    let top = 0
    let travel = 1
    let width = 0
    let height = 0

    const paint = () => {
      frame = 0
      const offset = top - stage.getBoundingClientRect().top
      const p = reduced.matches ? 1 : offset < 1 ? 0 : clamp(offset / travel)
      if (last === p) return
      last = p
      stage.style.setProperty('--copy-in', String(clamp((p - 0.45) / 0.32)))
      draw?.(width, height, p, resolvedTheme === 'dark')
    }

    const schedule = () => {
      if (visible && !frame && !reduced.matches) frame = requestAnimationFrame(paint)
    }

    const resize = () => {
      top = parseFloat(getComputedStyle(pin).top) || 0
      travel = Math.max(1, stage.offsetHeight - pin.offsetHeight)
      width = canvas.clientWidth
      height = canvas.clientHeight
      const ratio = Math.min(devicePixelRatio, 2)
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
      ctx?.setTransform(ratio, 0, 0, ratio, 0, 0)
      last = -1
      paint()
    }

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) paint()
    })
    const ro = new ResizeObserver(resize)
    io.observe(stage)
    ro.observe(canvas)
    ro.observe(stage)
    window.addEventListener('scroll', schedule, { passive: true })
    reduced.addEventListener('change', resize)
    resize()

    return () => {
      io.disconnect()
      ro.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule)
      reduced.removeEventListener('change', resize)
    }
  }, [resolvedTheme])

  return (
    <div
      ref={stageRef}
      data-argus-stage
      className="relative my-8 h-[175svh] w-screen motion-reduce:h-auto"
      style={{ marginInline: 'calc(50% - 50vw)' }}
    >
      <div className="sticky top-[var(--header-h)] flex h-[calc(100dvh-var(--header-h))] flex-col items-center justify-end px-4 pb-[7svh] motion-reduce:relative motion-reduce:top-auto motion-reduce:h-auto motion-reduce:pt-56">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[-6%] h-[112%] w-full [mask-image:linear-gradient(transparent,black_14%,black_52%,transparent_84%)]"
        />
        <div className="relative isolate text-center before:absolute before:-inset-x-16 before:-inset-y-8 before:-z-10 before:bg-[radial-gradient(ellipse,var(--surface)_18%,transparent_72%)]">
          <h2 className="dp-display text-[clamp(28px,4vw,58px)]">
            {zh ? '同一份公告，只算一个来源' : 'One announcement, one source'}
          </h2>
          <p
            className="mx-auto mt-4 max-w-[600px] text-balance text-[clamp(15px,1.5vw,21px)] leading-relaxed"
            style={{
              opacity: 'var(--copy-in,1)',
              transform: 'translateY(calc((1 - var(--copy-in,1)) * 20px))',
            }}
          >
            {zh
              ? '十篇帖子转发同一份申请指南，也只有一份原文。Argus 把转载归在一起，让你看清哪些说法有独立来源支持。'
              : 'Ten posts can all quote the same guide. Argus groups reposts together so you can see which claims have independent support.'}
          </p>
        </div>
      </div>
    </div>
  )
}
