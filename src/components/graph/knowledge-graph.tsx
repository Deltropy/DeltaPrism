'use client'

import { ArticleLink as Link, useArticleNavigation } from '../news/article-link'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import {
  ArrowUpRight,
  Download,
  FileText,
  LocateFixed,
  Maximize2,
  Minimize2,
  Minus,
  Network,
  Plus,
  Search,
  X,
} from 'lucide-react'
import type { GraphNode, KnowledgeGraphData } from '@/lib/content/graph'
import { fileTypeLabel, formatFileSize } from '@/lib/content/vault-files'
import { getCategoryLabel, type PostCategory } from '@/lib/content/posts'
import { useSite } from '@/components/theme-provider'
import './knowledge-graph.css'

const CATEGORY_COLORS: Record<string, { light: string; dark: string }> = {
  product: { light: '#3b6cf6', dark: '#7aa2ff' },
  organization: { light: '#7c5cf0', dark: '#a78bfa' },
  science: { light: '#0f9d74', dark: '#34d399' },
  research: { light: '#d97706', dark: '#fbbf24' },
  publication: { light: '#db2777', dark: '#f472b6' },
}
const FALLBACK_COLOR = { light: '#4f7cff', dark: '#8fb0ff' }
const FILE_COLOR = { light: '#64748b', dark: '#94a3b8' }
const CATEGORY_ORDER = ['product', 'organization', 'science', 'research', 'publication']

function categoryColor(category: string | null | undefined, dark: boolean) {
  const entry = (category && CATEGORY_COLORS[category]) || FALLBACK_COLOR
  return dark ? entry.dark : entry.light
}

function colorAlpha(color: string, alpha: number) {
  const value = color.trim()
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value)
  if (hex) {
    let digits = hex[1]
    if (digits.length === 3) digits = digits.split('').map(part => part + part).join('')
    const num = parseInt(digits, 16)
    return `rgba(${(num >> 16) & 255},${(num >> 8) & 255},${num & 255},${alpha})`
  }
  const rgb = /^rgba?\(([^)]+)\)$/i.exec(value)
  if (rgb) {
    const parts = rgb[1].split(/[,\s/]+/).filter(Boolean).map(Number)
    if (parts.length >= 3) return `rgba(${parts[0]},${parts[1]},${parts[2]},${alpha})`
  }
  return value
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value))
}

function hashString(value: string) {
  let hash = 2166136261
  for (let index = 0; index < value.length; index++) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619)
  }
  return hash >>> 0
}

function seededRandom(seed: number) {
  let state = seed || 1
  return () => {
    state |= 0
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

interface SimNode extends GraphNode {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  degree: number
  fixed: boolean
}

interface SimEdge {
  a: SimNode
  b: SimNode
  source: string
  target: string
  kind: 'post' | 'file'
}

interface Layout {
  nodes: SimNode[]
  edges: SimEdge[]
  alpha: number
  raf: number
  running: boolean
}

interface Palette {
  surface: string
  ink: string
  dim: string
  line: string
  accent: string
  font: string
  dark: boolean
}

type Gesture =
  | { type: 'pan'; startX: number; startY: number; viewX: number; viewY: number }
  | { type: 'node'; node: SimNode; moved: boolean; offsetX: number; offsetY: number; startX: number; startY: number }
  | {
      type: 'pinch'
      dist: number
      k: number
      worldX: number
      worldY: number
    }

function buildLayout(data: KnowledgeGraphData): Layout {
  const degree = new Map<string, number>()
  for (const edge of data.edges) {
    degree.set(edge.source, (degree.get(edge.source) || 0) + 1)
    degree.set(edge.target, (degree.get(edge.target) || 0) + 1)
  }
  const nodes: SimNode[] = data.nodes.map((node, index) => {
    const deg = degree.get(node.id) || 0
    const base = node.kind === 'file' ? 3.6 : 5
    const r = Math.min(19, base + Math.sqrt(deg) * 2.6)
    const angle = index * 2.399963229728653
    const radius = 34 * Math.sqrt(index + 1) * (node.kind === 'file' ? 1.2 : 1)
    const random = seededRandom(hashString(node.id))
    return {
      ...node,
      x: Math.cos(angle) * radius + (random() - 0.5) * 18,
      y: Math.sin(angle) * radius + (random() - 0.5) * 18,
      vx: 0,
      vy: 0,
      r,
      degree: deg,
      fixed: false,
    }
  })
  const byId = new Map(nodes.map(node => [node.id, node]))
  const edges: SimEdge[] = []
  for (const edge of data.edges) {
    const a = byId.get(edge.source)
    const b = byId.get(edge.target)
    if (!a || !b || a === b) continue
    edges.push({ a, b, source: edge.source, target: edge.target, kind: edge.kind })
  }
  return { nodes, edges, alpha: 0, raf: 0, running: false }
}

function stepLayout(layout: Layout) {
  const alpha = layout.alpha
  if (alpha <= 0) return
  const nodes = layout.nodes
  const count = nodes.length
  const repulsion = 9200
  for (let i = 0; i < count; i++) {
    const a = nodes[i]
    for (let j = i + 1; j < count; j++) {
      const b = nodes[j]
      let dx = b.x - a.x
      let dy = b.y - a.y
      let dist2 = dx * dx + dy * dy
      if (dist2 < 1) {
        dx = (hashString(a.id + b.id) % 7) - 3 || 1
        dy = (hashString(b.id + a.id) % 7) - 3 || 1
        dist2 = dx * dx + dy * dy
      }
      const dist = Math.sqrt(dist2)
      const force = (repulsion / dist2) * alpha
      const fx = (dx / dist) * force
      const fy = (dy / dist) * force
      a.vx -= fx
      a.vy -= fy
      b.vx += fx
      b.vy += fy
      const min = a.r + b.r + 30
      if (dist < min) {
        const push = ((min - dist) / dist) * 0.5 * alpha
        a.vx -= dx * push
        a.vy -= dy * push
        b.vx += dx * push
        b.vy += dy * push
      }
    }
    a.vx -= a.x * 0.012 * alpha
    a.vy -= a.y * 0.012 * alpha
  }
  for (const edge of layout.edges) {
    const { a, b } = edge
    const dx = b.x - a.x
    const dy = b.y - a.y
    const dist = Math.sqrt(dx * dx + dy * dy) || 1
    const target = 88 + a.r + b.r
    const force = (dist - target) * 0.032 * alpha
    const fx = (dx / dist) * force
    const fy = (dy / dist) * force
    a.vx += fx
    a.vy += fy
    b.vx -= fx
    b.vy -= fy
  }
  const maxSpeed = 24
  for (const node of nodes) {
    if (node.fixed) {
      node.vx = 0
      node.vy = 0
      continue
    }
    node.vx *= 0.8
    node.vy *= 0.8
    const speed = Math.hypot(node.vx, node.vy)
    if (speed > maxSpeed) {
      node.vx *= maxSpeed / speed
      node.vy *= maxSpeed / speed
    }
    const move = Math.max(alpha, 0.2)
    node.x += node.vx * move
    node.y += node.vy * move
  }
  layout.alpha = alpha * 0.982
  if (layout.alpha < 0.015) layout.alpha = 0
}

function readColor(root: CSSStyleDeclaration, name: string, fallback: string) {
  let value = root.getPropertyValue(name).trim()
  if (value.startsWith('var(')) {
    const inner = value.slice(4, -1).split(',')[0].trim()
    value = root.getPropertyValue(inner).trim()
  }
  return value || fallback
}

function readPalette(): Palette {
  const root = getComputedStyle(document.documentElement)
  const body = getComputedStyle(document.body)
  return {
    surface: readColor(root, '--surface', '#ffffff'),
    ink: readColor(root, '--ink', '#101114'),
    dim: readColor(root, '--dim', '#535d70'),
    line: readColor(root, '--line', '#dce1ea'),
    accent: readColor(root, '--accent', '#3b6cf6'),
    font: body.fontFamily || 'system-ui, sans-serif',
    dark: document.documentElement.dataset.theme === 'dark',
  }
}

function nodeMatches(node: GraphNode, search: string, category: string) {
  if (category !== 'all' && (node.kind !== 'post' || node.category !== category)) return false
  if (!search) return true
  const haystack = [node.title.en, node.title.zh, node.slug, node.filename, ...(node.tags || [])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
  return haystack.includes(search)
}

function truncateLabel(ctx: CanvasRenderingContext2D, text: string, maxWidth: number) {
  if (ctx.measureText(text).width <= maxWidth) return text
  let low = 1
  let high = text.length
  while (low < high) {
    const mid = Math.ceil((low + high) / 2)
    if (ctx.measureText(text.slice(0, mid) + '…').width <= maxWidth) low = mid
    else high = mid - 1
  }
  return text.slice(0, low).trimEnd() + '…'
}

function RelationGroup({ title, items, lang, onPick }: {
  title: string
  items: GraphNode[]
  lang: 'zh' | 'en'
  onPick: (id: string) => void
}) {
  if (!items.length) return null
  return (
    <section className="kg-rel">
      <h3>{title}<span>{items.length}</span></h3>
      <ul>
        {items.map(item => (
          <li key={item.id}>
            <button type="button" onClick={() => onPick(item.id)}>
              {item.kind === 'file' && <FileText size={13} aria-hidden="true" />}
              <span>{item.title[lang] || item.filename || item.slug || item.id}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function KnowledgeGraph({ data, initialFocus }: { data: KnowledgeGraphData; initialFocus?: string }) {
  const { navigate, indicator } = useArticleNavigation()
  const { locale, resolvedTheme } = useSite()
  const zh = locale.startsWith('zh')
  const lang: 'zh' | 'en' = zh ? 'zh' : 'en'
  const dark = resolvedTheme === 'dark'
  const [selectedId, setSelectedId] = useState<string | null>(() => {
    if (!initialFocus) return null
    return data.nodes.find(node => node.id === initialFocus || node.slug === initialFocus || node.filename === initialFocus)?.id || null
  })
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [showFiles, setShowFiles] = useState(true)
  const [expanded, setExpanded] = useState(false)

  const byId = useMemo(() => new Map(data.nodes.map(node => [node.id, node])), [data.nodes])
  const adjacency = useMemo(() => {
    const map = new Map<string, Set<string>>()
    for (const edge of data.edges) {
      if (!map.has(edge.source)) map.set(edge.source, new Set())
      if (!map.has(edge.target)) map.set(edge.target, new Set())
      map.get(edge.source)!.add(edge.target)
      map.get(edge.target)!.add(edge.source)
    }
    return map
  }, [data.edges])
  const categories = useMemo(() => {
    const present = new Set(data.nodes.flatMap(node => node.kind === 'post' && node.category ? [node.category] : []))
    return CATEGORY_ORDER.filter(item => present.has(item))
  }, [data.nodes])
  const relations = useMemo(() => {
    const outgoingPosts = new Map<string, GraphNode[]>()
    const incomingPosts = new Map<string, GraphNode[]>()
    const outgoingFiles = new Map<string, GraphNode[]>()
    const push = (map: Map<string, GraphNode[]>, key: string, node: GraphNode | undefined) => {
      if (!node) return
      const list = map.get(key) || []
      if (!list.some(item => item.id === node.id)) list.push(node)
      map.set(key, list)
    }
    for (const edge of data.edges) {
      const target = byId.get(edge.target)
      const source = byId.get(edge.source)
      if (edge.kind === 'file') {
        push(outgoingFiles, edge.source, target)
        push(incomingPosts, edge.target, source)
      } else {
        push(outgoingPosts, edge.source, target)
        push(incomingPosts, edge.target, source)
      }
    }
    return { outgoingPosts, incomingPosts, outgoingFiles }
  }, [data.edges, byId])
  const matchedIds = useMemo(() => {
    const search = query.trim().toLowerCase()
    if (!search && category === 'all') return []
    return data.nodes
      .filter(node => (showFiles || node.kind !== 'file') && nodeMatches(node, search, category))
      .map(node => node.id)
  }, [data.nodes, query, category, showFiles])
  const filterActive = query.trim() !== '' || category !== 'all'
  const selectedNode = selectedId ? byId.get(selectedId) || null : null

  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const tipRef = useRef<HTMLDivElement>(null)
  const layoutRef = useRef<Layout | null>(null)
  const viewRef = useRef({ x: 0, y: 0, k: 1 })
  const paletteRef = useRef<Palette | null>(null)
  const selectedRef = useRef<string | null>(selectedId)
  const hoverRef = useRef<string | null>(null)
  const queryRef = useRef('')
  const categoryRef = useRef('all')
  const showFilesRef = useRef(true)
  const langRef = useRef<'zh' | 'en'>(lang)
  const localeRef = useRef(locale)
  const adjacencyRef = useRef(adjacency)
  const sizeRef = useRef({ w: 0, h: 0 })
  const autoFitRef = useRef(true)
  const drawRef = useRef<() => void>(() => {})
  const pointersRef = useRef(new Map<number, { x: number; y: number }>())
  const gestureRef = useRef<Gesture | null>(null)
  const lastClickRef = useRef<{ id: string; time: number } | null>(null)

  const draw = useCallback(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    const layout = layoutRef.current
    if (!canvas || !wrap || !layout) return
    const width = wrap.clientWidth
    const height = wrap.clientHeight
    if (!width || !height) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    if (sizeRef.current.w !== width || sizeRef.current.h !== height) {
      sizeRef.current = { w: width, h: height }
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(height * dpr)
    }
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const palette = paletteRef.current || (paletteRef.current = readPalette())
    const view = viewRef.current
    const { nodes, edges } = layout
    const filesVisible = showFilesRef.current
    const search = queryRef.current.trim().toLowerCase()
    const categoryFilter = categoryRef.current
    const filterOn = !!search || categoryFilter !== 'all'
    const focusCandidate = hoverRef.current || selectedRef.current
    const focusId = focusCandidate && nodes.some(node => node.id === focusCandidate && (filesVisible || node.kind !== 'file'))
      ? focusCandidate
      : null
    const neighbors = focusId ? adjacencyRef.current.get(focusId) : undefined
    const visible = (node: SimNode) => node.kind !== 'file' || filesVisible

    type Emphasis = 'focus' | 'near' | 'match' | 'normal' | 'dim'
    const emphasisOf = (node: SimNode): Emphasis => {
      if (focusId) {
        if (node.id === focusId) return 'focus'
        if (neighbors?.has(node.id)) return 'near'
        return 'dim'
      }
      if (filterOn) return nodeMatches(node, search, categoryFilter) ? 'match' : 'dim'
      return 'normal'
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, width, height)
    ctx.save()
    ctx.translate(view.x, view.y)
    ctx.scale(view.k, view.k)

    const edgeColor = (edge: SimEdge) => {
      const a = edge.a
      return a.kind === 'post' ? categoryColor(a.category, palette.dark) : (palette.dark ? FILE_COLOR.dark : FILE_COLOR.light)
    }
    const drawEdge = (edge: SimEdge, highlighted: boolean, alpha: number) => {
      if (!visible(edge.a) || !visible(edge.b)) return
      const color = highlighted ? palette.accent : colorAlpha(palette.dim, 1)
      ctx.strokeStyle = colorAlpha(color, alpha)
      ctx.lineWidth = (highlighted ? 1.6 : 1) / view.k
      ctx.beginPath()
      ctx.moveTo(edge.a.x, edge.a.y)
      ctx.lineTo(edge.b.x, edge.b.y)
      ctx.stroke()
      if (highlighted) {
        const dx = edge.b.x - edge.a.x
        const dy = edge.b.y - edge.a.y
        const dist = Math.hypot(dx, dy) || 1
        const ux = dx / dist
        const uy = dy / dist
        const tipX = edge.b.x - ux * (edge.b.r + 3)
        const tipY = edge.b.y - uy * (edge.b.r + 3)
        const size = 6 / view.k
        ctx.fillStyle = colorAlpha(palette.accent, 0.9)
        ctx.beginPath()
        ctx.moveTo(tipX, tipY)
        ctx.lineTo(tipX - ux * size - uy * size * 0.45, tipY - uy * size + ux * size * 0.45)
        ctx.lineTo(tipX - ux * size + uy * size * 0.45, tipY - uy * size - ux * size * 0.45)
        ctx.closePath()
        ctx.fill()
      }
    }

    const highlightedEdges = new Set<SimEdge>()
    if (focusId) {
      for (const edge of edges) {
        if (edge.source === focusId || edge.target === focusId) highlightedEdges.add(edge)
      }
    } else if (filterOn) {
      for (const edge of edges) {
        if (nodeMatches(edge.a, search, categoryFilter) && nodeMatches(edge.b, search, categoryFilter)) {
          highlightedEdges.add(edge)
        }
      }
    }

    for (const edge of edges) {
      if (highlightedEdges.has(edge)) continue
      let alpha = 0.22
      if (focusId) alpha = 0.05
      else if (filterOn) {
        const am = nodeMatches(edge.a, search, categoryFilter)
        const bm = nodeMatches(edge.b, search, categoryFilter)
        alpha = am || bm ? 0.14 : 0.04
      }
      drawEdge(edge, false, alpha)
    }
    for (const edge of highlightedEdges) drawEdge(edge, true, focusId ? 0.8 : 0.55)

    const order: Record<Emphasis, number> = { dim: 0, normal: 1, match: 2, near: 3, focus: 4 }
    const drawn = nodes
      .filter(visible)
      .map(node => ({ node, emphasis: emphasisOf(node) }))
      .sort((a, b) => order[a.emphasis] - order[b.emphasis])

    for (const { node, emphasis } of drawn) {
      const color = node.kind === 'post'
        ? categoryColor(node.category, palette.dark)
        : (palette.dark ? FILE_COLOR.dark : FILE_COLOR.light)
      const dimmed = emphasis === 'dim'
      const isSelected = node.id === selectedRef.current
      const isHover = node.id === hoverRef.current
      ctx.globalAlpha = dimmed ? 0.2 : 1
      if (isSelected || isHover) {
        ctx.shadowColor = colorAlpha(palette.accent, 0.55)
        ctx.shadowBlur = 18
      }
      if (node.kind === 'file') {
        const half = node.r * 0.92
        const radius = Math.max(2, half * 0.35)
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.roundRect(node.x - half, node.y - half, half * 2, half * 2, radius)
        ctx.fill()
        ctx.shadowBlur = 0
        ctx.lineWidth = 2 / view.k
        ctx.strokeStyle = palette.surface
        ctx.stroke()
        if (isSelected || isHover || emphasis === 'match') {
          ctx.lineWidth = 2 / view.k
          ctx.strokeStyle = palette.accent
          ctx.beginPath()
          ctx.roundRect(node.x - half - 3 / view.k, node.y - half - 3 / view.k, half * 2 + 6 / view.k, half * 2 + 6 / view.k, radius + 2)
          ctx.stroke()
        }
      } else {
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(node.x, node.y, node.r, 0, Math.PI * 2)
        ctx.fill()
        ctx.shadowBlur = 0
        ctx.lineWidth = 2 / view.k
        ctx.strokeStyle = palette.surface
        ctx.stroke()
        if (isSelected || isHover || emphasis === 'match') {
          ctx.lineWidth = 2.2 / view.k
          ctx.strokeStyle = palette.accent
          ctx.beginPath()
          ctx.arc(node.x, node.y, node.r + 4 / view.k, 0, Math.PI * 2)
          ctx.stroke()
        }
      }
    }
    ctx.globalAlpha = 1
    ctx.restore()

    // Labels are drawn in screen space so text stays crisp at every zoom level.
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'top'
    ctx.lineJoin = 'round'
    for (const { node, emphasis } of drawn) {
      if (emphasis === 'dim') continue
      const isFocus = node.id === focusId
      const fileLabel = node.kind === 'file'
      if (fileLabel && !isFocus && view.k < 1.1) continue
      if (!fileLabel && !isFocus && view.k < 0.52) continue
      const text = node.title[langRef.current] || node.title.en || node.filename || node.slug || ''
      if (!text) continue
      const screenX = node.x * view.k + view.x
      const screenY = node.y * view.k + view.y + node.r * view.k + 9
      const fontSize = fileLabel ? 11 : 12
      ctx.font = `${isFocus ? 600 : 500} ${fontSize}px ${palette.font}`
      const label = truncateLabel(ctx, text, isFocus ? 200 : 148)
      ctx.lineWidth = 3
      ctx.strokeStyle = colorAlpha(palette.surface, 0.92)
      ctx.strokeText(label, screenX, screenY)
      ctx.fillStyle = isFocus || emphasis === 'match' ? palette.ink : colorAlpha(palette.ink, 0.78)
      ctx.fillText(label, screenX, screenY)
    }
  }, [])
  drawRef.current = draw

  const fitView = useCallback(() => {
    const layout = layoutRef.current
    const wrap = wrapRef.current
    if (!layout || !wrap) return
    const width = wrap.clientWidth
    const height = wrap.clientHeight
    if (!width || !height) return
    const nodes = layout.nodes.filter(node => node.kind !== 'file' || showFilesRef.current)
    if (!nodes.length) return
    let minX = Infinity
    let maxX = -Infinity
    let minY = Infinity
    let maxY = -Infinity
    for (const node of nodes) {
      minX = Math.min(minX, node.x - node.r)
      maxX = Math.max(maxX, node.x + node.r)
      minY = Math.min(minY, node.y - node.r)
      maxY = Math.max(maxY, node.y + node.r)
    }
    const padding = clamp(Math.min(width, height) * 0.09, 28, 76)
    const bw = Math.max(maxX - minX, 1)
    const bh = Math.max(maxY - minY, 1)
    const k = clamp(Math.min((width - padding * 2) / bw, (height - padding * 2) / bh), 0.35, 1.5)
    const cx = (minX + maxX) / 2
    const cy = (minY + maxY) / 2
    viewRef.current = { k, x: width / 2 - cx * k, y: height / 2 - cy * k }
    autoFitRef.current = true
    draw()
  }, [draw])

  const centerOn = useCallback((id: string) => {
    const layout = layoutRef.current
    const wrap = wrapRef.current
    const node = layout?.nodes.find(item => item.id === id)
    if (!layout || !wrap || !node) return
    const width = wrap.clientWidth
    const height = wrap.clientHeight
    const k = Math.max(viewRef.current.k, 0.95)
    viewRef.current = { k, x: width / 2 - node.x * k, y: height / 2 - node.y * k }
    autoFitRef.current = false
    draw()
  }, [draw])

  const startLoop = useCallback(() => {
    const layout = layoutRef.current
    if (!layout || layout.running) return
    layout.running = true
    const frame = () => {
      const current = layoutRef.current
      if (!current) return
      if (current.alpha > 0) {
        stepLayout(current)
        drawRef.current()
        if (current.alpha > 0) {
          current.raf = requestAnimationFrame(frame)
          return
        }
      }
      current.running = false
    }
    layout.raf = requestAnimationFrame(frame)
  }, [])

  const reheat = useCallback((alpha: number) => {
    const layout = layoutRef.current
    if (!layout) return
    layout.alpha = Math.max(layout.alpha, alpha)
    startLoop()
  }, [startLoop])

  useEffect(() => {
    selectedRef.current = selectedId
    draw()
  }, [selectedId, draw])
  useEffect(() => {
    queryRef.current = query
    draw()
  }, [query, draw])
  useEffect(() => {
    categoryRef.current = category
    draw()
  }, [category, draw])
  useEffect(() => {
    showFilesRef.current = showFiles
    if (!showFiles && selectedRef.current && byId.get(selectedRef.current)?.kind === 'file') {
      setSelectedId(null)
      return
    }
    draw()
  }, [showFiles, byId, draw])
  useEffect(() => {
    langRef.current = lang
    localeRef.current = locale
    draw()
  }, [lang, locale, draw])
  useEffect(() => {
    adjacencyRef.current = adjacency
  }, [adjacency])

  useEffect(() => {
    const layout = buildLayout(data)
    layoutRef.current = layout
    layout.alpha = 1
    const ticks = Math.min(340, Math.max(160, 420 - layout.nodes.length))
    for (let index = 0; index < ticks && layout.alpha > 0.012; index++) stepLayout(layout)
    layout.alpha = 0
    paletteRef.current = readPalette()
    const frame = requestAnimationFrame(() => {
      fitView()
      if (selectedRef.current) centerOn(selectedRef.current)
    })
    return () => {
      cancelAnimationFrame(frame)
      if (layout.raf) cancelAnimationFrame(layout.raf)
      layout.running = false
      if (layoutRef.current === layout) layoutRef.current = null
    }
  }, [data, fitView, centerOn])

  useEffect(() => {
    const wrap = wrapRef.current
    if (!wrap) return
    const observer = new ResizeObserver(() => {
      draw()
      if (autoFitRef.current) requestAnimationFrame(() => fitView())
    })
    observer.observe(wrap)
    return () => observer.disconnect()
  }, [draw, fitView])

  useEffect(() => {
    paletteRef.current = readPalette()
    draw()
    const observer = new MutationObserver(() => {
      paletteRef.current = readPalette()
      draw()
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [draw, resolvedTheme])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const rect = canvas.getBoundingClientRect()
      const x = event.clientX - rect.left
      const y = event.clientY - rect.top
      const view = viewRef.current
      const factor = Math.exp(-event.deltaY * (event.ctrlKey ? 0.008 : 0.0018))
      const nextK = clamp(view.k * factor, 0.3, 3.5)
      const wx = (x - view.x) / view.k
      const wy = (y - view.y) / view.k
      view.k = nextK
      view.x = x - wx * nextK
      view.y = y - wy * nextK
      autoFitRef.current = false
      draw()
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    return () => canvas.removeEventListener('wheel', onWheel)
  }, [draw])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (expanded) {
        setExpanded(false)
        return
      }
      if (selectedRef.current) {
        setSelectedId(null)
        return
      }
      if (hoverRef.current) {
        hoverRef.current = null
        draw()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [expanded, draw])

  useEffect(() => {
    const url = new URL(window.location.href)
    if (selectedId) {
      const node = byId.get(selectedId)
      const value = node?.slug || node?.filename
      if (value) url.searchParams.set('focus', value)
      else url.searchParams.delete('focus')
    } else {
      url.searchParams.delete('focus')
    }
    window.history.replaceState(null, '', url.toString())
  }, [selectedId, byId])

  function pointerPosition(event: ReactPointerEvent<HTMLCanvasElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }

  function findNodeAt(screenX: number, screenY: number): SimNode | null {
    const layout = layoutRef.current
    if (!layout) return null
    const view = viewRef.current
    const wx = (screenX - view.x) / view.k
    const wy = (screenY - view.y) / view.k
    let best: SimNode | null = null
    let bestDist = Infinity
    for (const node of layout.nodes) {
      if (node.kind === 'file' && !showFilesRef.current) continue
      const dist = Math.hypot(node.x - wx, node.y - wy)
      if (dist <= node.r + 5 / view.k && dist < bestDist) {
        best = node
        bestDist = dist
      }
    }
    return best
  }

  function updateTooltip(node: SimNode | null, x: number, y: number) {
    const tip = tipRef.current
    const wrap = wrapRef.current
    if (!tip || !wrap) return
    if (!node) {
      tip.style.opacity = '0'
      return
    }
    const title = node.title[langRef.current] || node.title.en || node.filename || node.slug || ''
    const meta = node.kind === 'post'
      ? getCategoryLabel(localeRef.current, (node.category || 'product') as PostCategory)
      : fileTypeLabel(node.mime, node.filename)
    tip.textContent = `${title}\n${meta}`
    tip.style.opacity = '1'
    const tipWidth = tip.offsetWidth || 180
    const tipHeight = tip.offsetHeight || 44
    const left = clamp(x + 16, 10, Math.max(10, wrap.clientWidth - tipWidth - 10))
    const top = clamp(y + 16, 10, Math.max(10, wrap.clientHeight - tipHeight - 10))
    tip.style.transform = `translate(${left}px, ${top}px)`
  }

  function activateNode(node: SimNode) {
    if (node.kind === 'post') navigate(node.url)
    else window.open(node.url, '_blank', 'noopener,noreferrer')
  }

  function onPointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = event.currentTarget
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const { x, y } = pointerPosition(event)
    pointersRef.current.set(event.pointerId, { x, y })
    try { canvas.setPointerCapture(event.pointerId) } catch { /* ignore */ }
    if (pointersRef.current.size === 2) {
      const [first, second] = [...pointersRef.current.values()]
      const midX = (first.x + second.x) / 2
      const midY = (first.y + second.y) / 2
      const dist = Math.hypot(second.x - first.x, second.y - first.y) || 1
      const view = viewRef.current
      for (const node of layoutRef.current?.nodes || []) if (node.fixed) node.fixed = false
      gestureRef.current = {
        type: 'pinch',
        dist,
        k: view.k,
        worldX: (midX - view.x) / view.k,
        worldY: (midY - view.y) / view.k,
      }
      return
    }
    const view = viewRef.current
    const hit = findNodeAt(x, y)
    if (hit) {
      gestureRef.current = {
        type: 'node',
        node: hit,
        moved: false,
        offsetX: hit.x - (x - view.x) / view.k,
        offsetY: hit.y - (y - view.y) / view.k,
        startX: x,
        startY: y,
      }
    } else {
      gestureRef.current = { type: 'pan', startX: x, startY: y, viewX: view.x, viewY: view.y }
      canvas.style.cursor = 'grabbing'
      updateTooltip(null, 0, 0)
    }
  }

  function onPointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = event.currentTarget
    const { x, y } = pointerPosition(event)
    if (pointersRef.current.has(event.pointerId)) pointersRef.current.set(event.pointerId, { x, y })
    const gesture = gestureRef.current
    if (gesture?.type === 'pinch') {
      if (pointersRef.current.size >= 2) {
        const [first, second] = [...pointersRef.current.values()]
        const midX = (first.x + second.x) / 2
        const midY = (first.y + second.y) / 2
        const dist = Math.hypot(second.x - first.x, second.y - first.y) || 1
        const nextK = clamp(gesture.k * (dist / gesture.dist), 0.3, 3.5)
        viewRef.current.k = nextK
        viewRef.current.x = midX - gesture.worldX * nextK
        viewRef.current.y = midY - gesture.worldY * nextK
        autoFitRef.current = false
        draw()
      }
      return
    }
    if (gesture?.type === 'pan') {
      viewRef.current.x = gesture.viewX + (x - gesture.startX)
      viewRef.current.y = gesture.viewY + (y - gesture.startY)
      autoFitRef.current = false
      draw()
      return
    }
    if (gesture?.type === 'node') {
      if (!gesture.moved) {
        if (Math.hypot(x - gesture.startX, y - gesture.startY) < 4) return
        gesture.moved = true
        gesture.node.fixed = true
        canvas.style.cursor = 'grabbing'
        updateTooltip(null, 0, 0)
      }
      const view = viewRef.current
      gesture.node.x = (x - view.x) / view.k + gesture.offsetX
      gesture.node.y = (y - view.y) / view.k + gesture.offsetY
      gesture.node.vx = 0
      gesture.node.vy = 0
      reheat(0.28)
      draw()
      return
    }
    const hit = findNodeAt(x, y)
    const nextHover = hit?.id || null
    if (hoverRef.current !== nextHover) {
      hoverRef.current = nextHover
      canvas.style.cursor = nextHover ? 'pointer' : 'grab'
      draw()
    }
    updateTooltip(hit, x, y)
  }

  function onPointerUp(event: ReactPointerEvent<HTMLCanvasElement>) {
    const canvas = event.currentTarget
    pointersRef.current.delete(event.pointerId)
    try { canvas.releasePointerCapture(event.pointerId) } catch { /* ignore */ }
    const gesture = gestureRef.current
    if (pointersRef.current.size === 0) gestureRef.current = null
    else if (pointersRef.current.size === 1) gestureRef.current = null
    if (!gesture || gesture.type === 'pinch') return
    if (gesture.type === 'pan') {
      const { x, y } = pointerPosition(event)
      if (Math.hypot(x - gesture.startX, y - gesture.startY) < 4 && selectedRef.current) {
        setSelectedId(null)
      }
      canvas.style.cursor = hoverRef.current ? 'pointer' : 'grab'
      return
    }
    if (gesture.moved) {
      gesture.node.fixed = false
      reheat(0.2)
      canvas.style.cursor = hoverRef.current ? 'pointer' : 'grab'
      return
    }
    const now = Date.now()
    const last = lastClickRef.current
    if (last && last.id === gesture.node.id && now - last.time < 350) {
      lastClickRef.current = null
      activateNode(gesture.node)
      return
    }
    lastClickRef.current = { id: gesture.node.id, time: now }
    setSelectedId(gesture.node.id)
    canvas.style.cursor = 'pointer'
  }

  function onPointerLeave() {
    if (gestureRef.current) return
    if (hoverRef.current) {
      hoverRef.current = null
      draw()
    }
    updateTooltip(null, 0, 0)
    if (canvasRef.current) canvasRef.current.style.cursor = 'grab'
  }

  function zoomBy(factor: number) {
    const wrap = wrapRef.current
    if (!wrap) return
    const view = viewRef.current
    const cx = wrap.clientWidth / 2
    const cy = wrap.clientHeight / 2
    const nextK = clamp(view.k * factor, 0.3, 3.5)
    const wx = (cx - view.x) / view.k
    const wy = (cy - view.y) / view.k
    view.k = nextK
    view.x = cx - wx * nextK
    view.y = cy - wy * nextK
    autoFitRef.current = false
    draw()
  }

  function focusNode(id: string) {
    const node = byId.get(id)
    if (node?.kind === 'file' && !showFilesRef.current) setShowFiles(true)
    setSelectedId(id)
    centerOn(id)
  }

  function toggleExpanded() {
    setExpanded(value => !value)
    autoFitRef.current = true
    window.setTimeout(() => fitView(), 90)
  }

  const selectedPosts = selectedId ? relations.outgoingPosts.get(selectedId) || [] : []
  const selectedBacklinks = selectedId ? relations.incomingPosts.get(selectedId) || [] : []
  const selectedFiles = selectedId ? relations.outgoingFiles.get(selectedId) || [] : []
  const catColor = (value: string | null | undefined) => categoryColor(value, dark)
  const fileColor = dark ? FILE_COLOR.dark : FILE_COLOR.light
  const filteredCount = matchedIds.length

  return (
    <main className="kg-page">
      {indicator}
      <header className="kg-head">
        <p className="kg-overline"><Network size={14} aria-hidden="true" />{zh ? '组织 · 知识图谱' : 'Organization · Knowledge Graph'}</p>
        <h1 className="dp-display">{zh ? '知识图谱' : 'Knowledge Graph'}</h1>
        <p className="kg-lead">
          {zh
            ? '以图谱方式浏览文章与附件之间的引用关系。拖动节点整理布局，点击查看引用和反向链接，双击打开文章。'
            : 'Explore how articles and attachments reference each other. Drag nodes to rearrange the layout, click to inspect links and backlinks, and double-click to open an article.'}
        </p>
        <p className="kg-stats">
          {zh
            ? `${data.postCount} 篇文章 · ${data.fileCount} 个附件 · ${data.edges.length} 条引用`
            : `${data.postCount} posts · ${data.fileCount} files · ${data.edges.length} links`}
        </p>
      </header>

      <div className={`kg-shell${expanded ? ' is-expanded' : ''}`}>
        <div className="kg-toolbar">
          <div className="kg-search">
            <Search size={15} aria-hidden="true" />
            <input
              value={query}
              onChange={event => setQuery(event.target.value)}
              onKeyDown={event => {
                if (event.key === 'Enter' && matchedIds[0]) {
                  focusNode(matchedIds[0])
                }
              }}
              placeholder={zh ? '搜索标题、标签或文件名…' : 'Search titles, tags or filenames…'}
              aria-label={zh ? '搜索图谱节点' : 'Search graph nodes'}
            />
            {query && (
              <button type="button" aria-label={zh ? '清除搜索' : 'Clear search'} onClick={() => setQuery('')}>
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
          <div className="kg-cats" role="group" aria-label={zh ? '按分类筛选' : 'Filter by category'}>
            <button type="button" aria-pressed={category === 'all'} onClick={() => setCategory('all')}>
              {zh ? '全部' : 'All'}
            </button>
            {categories.map(item => (
              <button
                key={item}
                type="button"
                aria-pressed={category === item}
                onClick={() => setCategory(category === item ? 'all' : item)}
              >
                <span className="kg-dot" style={{ background: catColor(item) }} aria-hidden="true" />
                {getCategoryLabel(locale, item as PostCategory)}
              </button>
            ))}
          </div>
          <div className="kg-actions">
            {filterActive && (
              <span className="kg-match">{zh ? `匹配 ${filteredCount}` : `${filteredCount} matches`}</span>
            )}
            <button
              type="button"
              className="kg-files"
              aria-pressed={showFiles}
              onClick={() => setShowFiles(value => !value)}
            >
              <FileText size={14} aria-hidden="true" />{zh ? '附件' : 'Files'}
            </button>
            <span className="kg-sep" aria-hidden="true" />
            <button type="button" aria-label={zh ? '缩小' : 'Zoom out'} onClick={() => zoomBy(0.82)}><Minus size={15} aria-hidden="true" /></button>
            <button type="button" aria-label={zh ? '放大' : 'Zoom in'} onClick={() => zoomBy(1.22)}><Plus size={15} aria-hidden="true" /></button>
            <button type="button" aria-label={zh ? '适应画布' : 'Fit to view'} onClick={() => fitView()}><LocateFixed size={15} aria-hidden="true" /></button>
            <button
              type="button"
              aria-label={expanded ? (zh ? '退出全屏' : 'Exit fullscreen') : (zh ? '全屏查看' : 'Fullscreen')}
              onClick={toggleExpanded}
            >
              {expanded ? <Minimize2 size={15} aria-hidden="true" /> : <Maximize2 size={15} aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div className="kg-stage" ref={wrapRef}>
          <canvas
            ref={canvasRef}
            role="img"
            aria-label={zh ? '文章引用关系知识图谱' : 'Knowledge graph of article citations'}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onPointerLeave={onPointerLeave}
          />
          <div className="kg-tip" ref={tipRef} aria-hidden="true" />

          {!!categories.length && (
            <div className="kg-legend" aria-hidden="true">
              {categories.map(item => (
                <span key={item}><i className="kg-dot" style={{ background: catColor(item) }} />{getCategoryLabel(locale, item as PostCategory)}</span>
              ))}
              {showFiles && <span><i className="kg-dot kg-dot-file" style={{ background: fileColor }} />{zh ? '附件' : 'Files'}</span>}
            </div>
          )}

          {!!data.nodes.length && (
            <div className="kg-hintbar" aria-hidden="true">
              {zh ? '拖动平移 · 滚轮缩放 · 单击查看关系 · 双击打开' : 'Drag to pan · Scroll to zoom · Click to inspect · Double-click to open'}
            </div>
          )}

          {!data.nodes.length && (
            <div className="kg-empty">
              <Network size={30} aria-hidden="true" />
              <strong>{zh ? '图谱还是空的' : 'Your graph is empty'}</strong>
              <p>
                {zh
                  ? '发布带 [[双链]] 或 Markdown 链接的文章后，这里会显示文章与附件的引用关系。'
                  : 'Publish posts with [[wikilinks]] or Markdown links to see citation relationships here.'}
              </p>
              <Link href="/news">{zh ? '浏览文章' : 'Browse articles'}</Link>
            </div>
          )}

          {!!data.nodes.length && !data.edges.length && (
            <div className="kg-empty-note">
              {zh
                ? '暂无引用关系：在文章中写入 [[笔记名]]、[文本](文件.pdf) 或指向其他文章的链接即可建立连接。'
                : 'No links yet: add [[note names]], [text](file.pdf) or links to other articles to connect nodes.'}
            </div>
          )}

          {selectedNode && (
            <aside className="kg-panel" aria-label={zh ? '节点详情' : 'Node details'}>
              <button
                type="button"
                className="kg-panel-close"
                aria-label={zh ? '关闭详情' : 'Close details'}
                onClick={() => setSelectedId(null)}
              >
                <X size={16} aria-hidden="true" />
              </button>
              {selectedNode.kind === 'post' ? (
                <>
                  <span className="kg-pill" style={{ color: catColor(selectedNode.category) }}>
                    <i className="kg-dot" style={{ background: catColor(selectedNode.category) }} />
                    {getCategoryLabel(locale, (selectedNode.category || 'product') as PostCategory)}
                  </span>
                  <h2 className="kg-panel-title">{selectedNode.title[lang] || selectedNode.title.en}</h2>
                  <p className="kg-panel-meta">
                    {selectedNode.publishedAt
                      ? new Date(selectedNode.publishedAt).toLocaleDateString(locale, { year: 'numeric', month: 'short', day: 'numeric' })
                      : ''}
                    {selectedNode.tags?.length ? `${selectedNode.publishedAt ? ' · ' : ''}${selectedNode.tags.slice(0, 4).map(tag => '#' + tag).join(' ')}` : ''}
                  </p>
                  {!!selectedNode.excerpt?.[lang] && <p className="kg-panel-excerpt">{selectedNode.excerpt[lang]}</p>}
                  <div className="kg-panel-actions">
                    <Link href={selectedNode.url} className="kg-read">
                      {zh ? '阅读文章' : 'Read article'} <ArrowUpRight size={14} aria-hidden="true" />
                    </Link>
                    <button type="button" className="kg-locate" onClick={() => centerOn(selectedNode.id)}>
                      <LocateFixed size={14} aria-hidden="true" />{zh ? '定位' : 'Locate'}
                    </button>
                  </div>
                  <RelationGroup title={zh ? '引用' : 'Links'} items={selectedPosts} lang={lang} onPick={focusNode} />
                  <RelationGroup title={zh ? '反向链接' : 'Backlinks'} items={selectedBacklinks} lang={lang} onPick={focusNode} />
                  <RelationGroup title={zh ? '引用附件' : 'Attachments'} items={selectedFiles} lang={lang} onPick={focusNode} />
                  {!selectedPosts.length && !selectedBacklinks.length && !selectedFiles.length && (
                    <p className="kg-panel-empty">
                      {zh ? '这篇文章还没有引用或被引用。' : 'This article has no links or backlinks yet.'}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <span className="kg-pill"><FileText size={12} aria-hidden="true" />{zh ? '附件' : 'Attachment'}</span>
                  <h2 className="kg-panel-title">{selectedNode.title[lang] || selectedNode.filename}</h2>
                  <p className="kg-panel-meta">
                    {fileTypeLabel(selectedNode.mime, selectedNode.filename)}
                    {selectedNode.size ? ` · ${formatFileSize(selectedNode.size)}` : ''}
                  </p>
                  <div className="kg-panel-actions">
                    <a className="kg-read" href={selectedNode.url} download={selectedNode.filename}>
                      <Download size={14} aria-hidden="true" />{zh ? '下载文件' : 'Download'}
                    </a>
                    <button type="button" className="kg-locate" onClick={() => centerOn(selectedNode.id)}>
                      <LocateFixed size={14} aria-hidden="true" />{zh ? '定位' : 'Locate'}
                    </button>
                  </div>
                  <RelationGroup title={zh ? '被以下文章引用' : 'Referenced by'} items={selectedBacklinks} lang={lang} onPick={focusNode} />
                </>
              )}
            </aside>
          )}
        </div>
      </div>
    </main>
  )
}
