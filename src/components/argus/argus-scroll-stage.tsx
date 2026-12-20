'use client'

import { useEffect, useRef } from 'react'
import { useSite } from '@/components/theme-provider'
import { createArgusConstellation } from './argus-constellation'

const clamp = (value: number) => Math.min(1, Math.max(0, value))

export function ArgusScrollStage({ zh }: { zh: boolean }) {
  const { resolvedTheme } = useSite()
  const stageRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const valueRef = useRef<HTMLSpanElement>(null)

  const finalLabel = '$0'

  useEffect(() => {
    const stage = stageRef.current
    const canvas = canvasRef.current
    const value = valueRef.current
    const pin = canvas?.parentElement
    if (!stage || !canvas || !value || !pin) return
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
      // Count down routine LLM cost from $42/mo of naive agent browsing to $0 deterministic fast loop
      const remaining = Math.round(42 * (1 - clamp(p / 0.8)))
      value.textContent = `$${remaining}`
      stage.style.setProperty('--p', p.toFixed(5))
      stage.style.setProperty('--copy-in', String(clamp((p - 0.78) / 0.14)))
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
      className="relative my-8 h-[240vh] w-screen motion-reduce:h-auto"
      style={{ marginInline: 'calc(50% - 50vw)' }}
    >
      <div className="sticky top-[var(--header-h)] flex h-[calc(100dvh-var(--header-h))] flex-col items-center justify-end px-4 pb-[7svh] motion-reduce:relative motion-reduce:top-auto motion-reduce:h-auto motion-reduce:pt-56">
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-[-6%] h-[112%] w-full [mask-image:linear-gradient(transparent,black_14%,black_52%,transparent_84%)]"
        />
        <div className="relative isolate text-center before:absolute before:-inset-x-16 before:-inset-y-8 before:-z-10 before:bg-[radial-gradient(ellipse,var(--surface)_18%,transparent_72%)]">
          <span className="sr-only">{finalLabel}</span>
          <span
            ref={valueRef}
            aria-hidden="true"
            className="block whitespace-nowrap text-[min(20vw,22svh,190px)] font-medium leading-none text-[var(--accent)] tabular-nums [text-shadow:0_0_32px_var(--surface)]"
          >
            {finalLabel}
          </span>
          <p
            className="mx-auto mt-4 max-w-[600px] text-balance text-[clamp(15px,1.5vw,21px)] leading-relaxed"
            style={{
              opacity: 'var(--copy-in,1)',
              transform: 'translateY(calc((1 - var(--copy-in,1)) * 20px))',
            }}
          >
            {zh
              ? '日常复查零大模型成本。快环在无密钥隔离沙盒中执行已验证脚本，仅在信源真正改版时唤醒慢环自愈。'
              : 'Zero LLM cost on routine checks. The fast loop executes verified scripts in a secret-free sandbox and wakes the slow loop only when a site changes.'}
          </p>
        </div>
      </div>
    </div>
  )
}
