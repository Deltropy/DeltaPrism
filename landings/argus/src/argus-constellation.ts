interface Node3D {
  sx: number
  sy: number
  sz: number
  tx: number
  ty: number
  tz: number
  hue: number
  r: number
  group: number
  px: number
  py: number
  radius: number
  next: Node3D | null
}

function easeOutCubic(t: number) {
  return 1 - (1 - t) ** 3
}

export function createArgusConstellation(ctx: CanvasRenderingContext2D) {
  const { sin, cos, PI } = Math
  const points: Node3D[] = []

  // Deterministic pseudo-random scatter for initial dispersed internet signals
  let seed = 133791
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }

  const addPoint = (tx: number, ty: number, tz: number, hue: number, r: number) => {
    const theta = rand() * PI * 2
    const phi = Math.acos(2 * rand() - 1)
    const dist = 1.9 + rand() * 2.5
    points.push({
      sx: dist * sin(phi) * cos(theta) * 1.45,
      sy: dist * sin(phi) * sin(theta) * 0.95,
      sz: dist * cos(phi),
      tx,
      ty,
      tz,
      hue,
      r,
      group: 0,
      px: 0,
      py: 0,
      radius: 0,
      next: null,
    })
  }

  // 1. Outer Slow-Loop ring (Meta-Agent governance & recon orbit)
  for (let i = 0; i < 168; i++) {
    const a = (i / 168) * PI * 2
    const rad = 1.48 + 0.04 * sin(a * 6)
    addPoint(rad * cos(a), 0.16 * sin(a * 3), rad * sin(a), 242, 1.95)
  }

  // 2. Tilted L0a-L3 adaptive routing ring
  for (let i = 0; i < 136; i++) {
    const a = (i / 136) * PI * 2
    const rad = 1.06
    const x = rad * cos(a)
    const y = rad * sin(a) * 0.56
    const z = rad * sin(a) * 0.83
    addPoint(x, y, z, 210, 1.75)
  }

  // 3. Inner Fast-Loop deterministic ring (zero-LLM core orbit)
  for (let i = 0; i < 112; i++) {
    const a = (i / 112) * PI * 2
    const rad = 0.64
    addPoint(rad * cos(a), -rad * sin(a) * 0.42, rad * sin(a) * 0.9, 192, 2.05)
  }

  // 4. Radial telemetry spokes connecting outer slow loop to inner fast loop
  for (let s = 0; s < 12; s++) {
    const a = (s / 12) * PI * 2
    for (let k = 1; k <= 9; k++) {
      const rad = 0.25 + (k / 9) * 1.18
      addPoint(rad * cos(a), 0.08 * sin(a * 2), rad * sin(a), 202, 1.05)
    }
  }

  // 5. Focused Argus iris core (Fibonacci sphere)
  const coreCount = 72
  const golden = PI * (3 - Math.sqrt(5))
  for (let i = 0; i < coreCount; i++) {
    const y = 1 - (i / (coreCount - 1)) * 2
    const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y))
    const theta = golden * i
    const rad = 0.24
    addPoint(cos(theta) * radiusAtY * rad, y * rad, sin(theta) * radiusAtY * rad, 186, 1.65)
  }

  const hues = [...new Set(points.map((p) => p.hue))]
  const bands = Array.from({ length: 32 }, (_, i) => ({
    alpha: Math.min(1, 0.55 + (i - 15.5) * 0.036),
    groups: hues.map((hue) => ({
      head: null as Node3D | null,
      light: `hsl(${hue}, 88%, 42%)`,
      dark: `hsl(${hue}, 90%, 74%)`,
    })),
  }))
  for (const p of points) p.group = hues.indexOf(p.hue)

  return (w: number, h: number, p: number, dark: boolean) => {
    const converge = easeOutCubic(Math.min(1, p / 0.78))
    const arc = sin(p * PI)
    const yaw = -0.35 + p * 1.35 * PI
    const pitch = 0.24 + 0.34 * arc
    const zoom = 0.92 + 0.34 * arc - 0.08 * p
    const scale = Math.min(w, h) * 0.34 * zoom
    const rScale = Math.min(1.65, Math.max(0.85, w / 1200)) * zoom
    const centerY = h * (0.46 - 0.1 * p)

    const sy = sin(yaw)
    const cy = cos(yaw)
    const sp = sin(pitch)
    const cp = cos(pitch)

    ctx.clearRect(0, 0, w, h)

    for (const pt of points) {
      const ux = pt.sx + (pt.tx - pt.sx) * converge
      const uy = pt.sy + (pt.ty - pt.sy) * converge
      const uz = pt.sz + (pt.tz - pt.sz) * converge

      const a = ux * cy + uz * sy
      const b = uz * cy - ux * sy
      const depth = uy * sp + b * cp
      const k = 5.2 / (5.2 - depth)

      pt.px = w / 2 + a * k * scale
      pt.py = centerY + (uy * cp - b * sp) * scale * k
      pt.radius = Math.min(4.2, k) * pt.r * rScale
      if (pt.px < -20 || pt.px > w + 20 || pt.py < -20 || pt.py > h + 20) continue

      const bucket = bands[Math.max(0, Math.min(31, Math.floor(16 + depth * 8)))].groups[pt.group]
      pt.next = bucket.head
      bucket.head = pt
    }

    for (const band of bands) {
      for (const group of band.groups) {
        if (!group.head) continue
        ctx.globalAlpha = band.alpha
        ctx.fillStyle = dark ? group.dark : group.light
        ctx.beginPath()
        for (let pt: Node3D | null = group.head; pt; pt = pt.next) {
          ctx.moveTo(pt.px + pt.radius, pt.py)
          ctx.arc(pt.px, pt.py, pt.radius, 0, 2 * PI)
        }
        ctx.fill()
        group.head = null
      }
    }
  }
}
