import { paintSignals } from './radar'
import { useEffect, useRef } from 'react'
import { usePrism } from './sdk'

interface OrbitDot {
  ring: number
  baseAngle: number
  radiusNorm: number
  speed: number
  size: number
  hueOffset: number
  wobble: number
}

export function useArgusCanvas(theme?:string) {
  const context = usePrism()
  const resolvedTheme = theme || context.resolvedTheme
  const heroRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const themeRef = useRef(resolvedTheme)
  themeRef.current = resolvedTheme

  useEffect(() => {
    const canvas = canvasRef.current
    const zone = heroRef.current
    if (!canvas || !zone) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const marks = Array.from(zone.querySelectorAll<HTMLElement>('[data-signal]'))
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    let frame: number | null = null
    let previous: number | undefined
    let visible = false
    let resized = true
    let ratio = 1
    let w = 0
    let h = 0

    let ptrX = 0
    let ptrY = 0
    let goalX = 0
    let goalY = 0
    let strength = 0
    let over = false
    let dirty = false
    let clientX = 0
    let clientY = 0

    // Concentric orbital particle field + drifting internet signal nodes
    const dots: OrbitDot[] = []
    const rings = [0.22, 0.34, 0.47, 0.61, 0.76, 0.92]
    rings.forEach((radiusNorm, rIdx) => {
      const count = 28 + rIdx * 18
      for (let i = 0; i < count; i++) {
        const t = i / count
        dots.push({
          ring: rIdx,
          baseAngle: t * Math.PI * 2 + rIdx * 0.43,
          radiusNorm,
          speed: (rIdx % 2 === 0 ? 1 : -1) * (0.00009 + (5 - rIdx) * 0.000022),
          size: 0.9 + (rIdx === 1 || rIdx === 3 ? 0.7 : 0.35) + ((i * 7) % 5) * 0.18,
          hueOffset: ((i * 19 + rIdx * 17) % 44) - 10,
          wobble: ((i * 13) % 11) * 0.55,
        })
      }
    })

    // Sparse ambient field signals converging toward the core
    const ambient = Array.from({ length: 140 }, (_, i) => {
      const seed = (i * 2654435761) >>> 0
      return {
        u: ((seed & 1023) / 1023) * 2 - 1,
        v: (((seed >>> 10) & 1023) / 1023) * 2 - 1,
        phase: ((seed >>> 20) & 255) / 40,
        size: 0.75 + ((seed >>> 28) / 15) * 1.15,
      }
    })

    const draw = (now: number) => {
      frame = null
      if (!visible || document.hidden) return
      const d = Math.min(window.devicePixelRatio || 1, 2)
      if (resized || ratio !== d) {
        w = canvas.clientWidth
        h = canvas.clientHeight
        if (!w || !h) return
        if (canvas.width !== Math.round(w * d)) canvas.width = Math.round(w * d)
        if (canvas.height !== Math.round(h * d)) canvas.height = Math.round(h * d)
        ctx.setTransform(d, 0, 0, d, 0, 0)
        ratio = d
        resized = false
        dirty = dirty || over
      }

      if (dirty) {
        const rect = canvas.getBoundingClientRect()
        const u = (clientX - rect.left) / rect.width - 0.5
        const v = (clientY - rect.top) / rect.height - 0.5
        over = Math.abs(u) <= 0.55 && Math.abs(v) <= 0.55
        if (over) {
          goalX = u
          goalY = v
        }
        dirty = false
      }

      const elapsed = previous == null ? 16 : Math.min(64, now - previous)
      const blend = 1 - Math.exp(-elapsed / 72)
      if (strength < 0.001 && over) {
        ptrX = goalX
        ptrY = goalY
      }
      ptrX += (goalX - ptrX) * blend
      ptrY += (goalY - ptrY) * blend
      strength += (Number(over) - strength) * blend
      previous = now

      ctx.clearRect(0, 0, w, h)
      const ms = reduced.matches ? 0 : now
      const dark = themeRef.current === 'dark'
      const activeStrength = reduced.matches ? 0 : strength

      const cx = w * 0.5 + ptrX * activeStrength * 36
      const cy = h * 0.5 + ptrY * activeStrength * 12
      const rx = Math.min(w * 0.45, h * 1.58)
      const ry = Math.min(h * 0.454, rx * 0.65)

      // Subtle radar sweep angle
      const sweep = (4.4 + ms * 0.00055) % (Math.PI * 2)

      paintSignals(ctx, marks, cx, cy, rx, ry, sweep, dark, reduced.matches)

      // Faint hairline orbital tracks
      ctx.lineWidth = 1
      for (let i = 0; i < rings.length; i++) {
        const rNorm = rings[i]
        ctx.beginPath()
        ctx.ellipse(cx, cy, rx * rNorm, ry * rNorm, 0, 0, Math.PI * 2)
        ctx.strokeStyle = dark ? 'rgba(148, 197, 255, 0.08)' : 'rgba(37, 99, 235, 0.07)'
        ctx.stroke()
      }

      // Soft sweep sector glow
      const sweepX = cx + Math.cos(sweep) * rx * 0.94
      const sweepY = cy + Math.sin(sweep) * ry * 0.94
      const grad = ctx.createLinearGradient(cx, cy, sweepX, sweepY)
      grad.addColorStop(0, dark ? 'rgba(56, 189, 248, 0.24)' : 'rgba(37, 99, 235, 0.18)')
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)')
      ctx.beginPath()
      ctx.moveTo(cx, cy)
      ctx.lineTo(sweepX, sweepY)
      ctx.strokeStyle = grad
      ctx.lineWidth = 1.6
      ctx.stroke()

      // Ambient drifting web signal particles
      for (const a of ambient) {
        const px = w * (0.5 + a.u * 0.48) + Math.sin(ms * 0.00035 + a.phase) * 12
        const py = h * (0.5 + a.v * 0.46) + Math.cos(ms * 0.00028 + a.phase) * 9
        const dist = Math.hypot((px - cx) / rx, (py - cy) / ry)
        const alpha = Math.max(0.06, Math.min(0.42, 0.34 - dist * 0.18))
        ctx.fillStyle = dark ? `rgba(125, 211, 252, ${alpha})` : `rgba(37, 99, 235, ${alpha})`
        ctx.beginPath()
        ctx.arc(px, py, a.size, 0, Math.PI * 2)
        ctx.fill()
      }

      // Orbital constellation dots that brighten as the radar sweep passes
      for (const dot of dots) {
        const angle = dot.baseAngle + ms * dot.speed
        const pullAngle = Math.atan2(ptrY * 0.58, ptrX)
        const angDiff = Math.atan2(Math.sin(angle - sweep), Math.cos(angle - sweep))
        const sweepHit = angDiff <= 0 && angDiff > -0.95 ? 1 + angDiff / 0.95 : 0

        const ptrDiff = Math.atan2(Math.sin(angle - pullAngle), Math.cos(angle - pullAngle))
        const ptrLift = activeStrength * Math.exp(-6 * ptrDiff * ptrDiff) * 0.045

        const radial = dot.radiusNorm + Math.sin(ms * 0.001 + dot.wobble) * 0.008 + ptrLift
        const px = cx + Math.cos(angle) * rx * radial
        const py = cy + Math.sin(angle) * ry * radial
        if (px < -6 || px > w + 6 || py < -6 || py > h + 6) continue

        // Depth perspective: front half of ellipse is slightly brighter and larger
        const depth = (Math.sin(angle) + 1) * 0.5
        const hue = sweepHit > 0.35 ? 192 - sweepHit * 24 : 204 + dot.hueOffset
        const lum = dark ? 62 + sweepHit * 24 : 44 + sweepHit * 14
        const r = dot.size * (0.72 + depth * 0.5 + sweepHit * 0.65)
        ctx.globalAlpha = Math.min(1, 0.24 + depth * 0.52 + sweepHit * 0.45)
        ctx.fillStyle = `hsl(${hue}, 90%, ${lum}%)`
        ctx.beginPath()
        ctx.arc(px, py, r, 0, Math.PI * 2)
        ctx.fill()
      }

      // Crisp focal core at center
      ctx.globalAlpha = 1
      const coreGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 26)
      coreGlow.addColorStop(0, dark ? 'rgba(186, 230, 253, 0.85)' : 'rgba(37, 99, 235, 0.55)')
      coreGlow.addColorStop(0.45, dark ? 'rgba(56, 189, 248, 0.22)' : 'rgba(56, 189, 248, 0.16)')
      coreGlow.addColorStop(1, 'rgba(56, 189, 248, 0)')
      ctx.fillStyle = coreGlow
      ctx.beginPath()
      ctx.arc(cx, cy, 26, 0, Math.PI * 2)
      ctx.fill()

      if (!reduced.matches) frame = requestAnimationFrame(draw)
    }

    const refresh = () => {
      if (frame != null) cancelAnimationFrame(frame)
      frame = null
      previous = undefined
      if (!visible || document.hidden) return
      if (reduced.matches) draw(0)
      else frame = requestAnimationFrame(draw)
    }

    const onMove = (event: PointerEvent) => {
      if (reduced.matches || event.pointerType === 'touch') return
      clientX = event.clientX
      clientY = event.clientY
      dirty = true
    }
    const onLeave = () => {
      dirty = false
      over = false
    }

    zone.addEventListener('pointermove', onMove)
    zone.addEventListener('pointerleave', onLeave)
    zone.addEventListener('pointercancel', onLeave)
    const ro = new ResizeObserver(() => {
      resized = true
      refresh()
    })
    ro.observe(canvas)
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (!visible) onLeave()
      refresh()
    })
    io.observe(canvas)
    const mo = new MutationObserver(refresh)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    document.addEventListener('visibilitychange', refresh)
    reduced.addEventListener('change', refresh)

    return () => {
      if (frame != null) cancelAnimationFrame(frame)
      zone.removeEventListener('pointermove', onMove)
      zone.removeEventListener('pointerleave', onLeave)
      zone.removeEventListener('pointercancel', onLeave)
      ro.disconnect()
      io.disconnect()
      mo.disconnect()
      document.removeEventListener('visibilitychange', refresh)
      reduced.removeEventListener('change', refresh)
    }
  }, [])

  return { heroRef, canvasRef }
}
