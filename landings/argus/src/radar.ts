// The sweep, particle rings and source marks share the same elliptical projection.
export function paintSignals(ctx: CanvasRenderingContext2D, marks: HTMLElement[], cx: number, cy: number,
  rx: number, ry: number, sweep: number, dark: boolean, still: boolean) {
  const tau = Math.PI * 2
  const ink = dark ? '148,197,255' : '35,75,216'
  ctx.save()
  ctx.translate(cx, cy)
  ctx.scale(1, ry / rx)
  const sector = ctx.createConicGradient(sweep - .74, 0, 0)
  sector.addColorStop(0, 'transparent')
  sector.addColorStop(.117, 'rgba(' + ink + ',.10)')
  sector.addColorStop(.118, 'transparent')
  ctx.fillStyle = sector
  ctx.beginPath()
  ctx.arc(0, 0, rx * .94, 0, tau)
  ctx.fill()
  ctx.restore()
  for (let i = 0; i < 96; i++) {
    const a = i * tau / 96
    const major = i % 8 === 0
    const radius = major ? 1 : .978
    ctx.strokeStyle = 'rgba(' + ink + (major ? ',.45)' : ',.19)')
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(a)*rx*.966, cy + Math.sin(a)*ry*.966)
    ctx.lineTo(cx + Math.cos(a)*rx*radius, cy + Math.sin(a)*ry*radius)
    ctx.stroke()
  }
  marks.forEach((mark, i) => {
    const a = (i + .32) * tau / marks.length
    const r = i % 2 ? .76 : .47
    const age = (sweep - a + tau) % tau
    const intensity = still ? (i % 2 ? .95 : .7) : Math.min(1, age / .20) * Math.max(0, 1 - age / 3.65) ** .64
    const scale = intensity * (1 + .26 * Math.exp(-((age - .25) ** 2) / .025))
    const x = cx + Math.cos(a) * rx * r
    const y = cy + Math.sin(a) * ry * r
    mark.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%,-50%) scale(' + scale + ')'
    mark.style.opacity = String(Math.min(1, intensity * 2.2))
  })
}
