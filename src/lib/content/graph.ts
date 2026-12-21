import type { Payload } from 'payload'
import type { Locale } from '../i18n'
import { visiblePosts } from '../posts-visibility'
import type { EditorialPost } from './posts'
import { publicReferences, vaultIndex, type VaultItem } from './vault'

export interface GraphTitle {
  en: string
  zh: string
}

export interface GraphNode {
  id: string
  kind: 'post' | 'file'
  slug?: string
  filename?: string
  title: GraphTitle
  excerpt?: GraphTitle
  category?: string | null
  tags?: string[]
  url: string
  mime?: string
  size?: number
  publishedAt?: string | null
}

export interface GraphEdge {
  source: string
  target: string
  kind: 'post' | 'file'
}

export interface KnowledgeGraphData {
  nodes: GraphNode[]
  edges: GraphEdge[]
  postCount: number
  fileCount: number
}

type TextMap = Partial<Record<Locale, string | null>>

function localized(value: unknown): GraphTitle {
  const map = (value && typeof value === 'object' ? value : {}) as TextMap
  const en = typeof map.en === 'string' ? map.en : ''
  const zh = typeof map['zh-CN'] === 'string' ? map['zh-CN'] : ''
  return { en: en || zh, zh: zh || en }
}

/**
 * Build the public citation graph from published posts and the media files
 * they reference (wikilinks, relative Markdown links and /api/media URLs).
 */
export async function knowledgeGraph(client: Payload): Promise<KnowledgeGraphData> {
  const [{ docs: notes }, { docs: media }] = await Promise.all([
    client.find({
      collection: 'posts', depth: 0, pagination: false, locale: 'all', draft: false,
      where: visiblePosts(),
      select: {
        slug: true, vaultPath: true, aliases: true, markdown: true, title: true, excerpt: true,
        category: true, tags: true, publishedAt: true,
      },
    }),
    client.find({
      collection: 'media', depth: 0, pagination: false,
      select: { vaultPath: true, filename: true, url: true, mimeType: true, alt: true, filesize: true },
    }),
  ])

  const mediaItems: VaultItem[] = media.flatMap(item => item.filename && item.url ? [{
    path: item.vaultPath || item.filename,
    aliases: [item.filename],
    url: item.url,
    mime: item.mimeType || '',
    alt: typeof item.alt === 'string' ? item.alt : undefined,
    filename: item.filename,
    size: item.filesize ?? undefined,
  }] : [])
  return buildGraph(notes, mediaItems)
}

type GraphNote = {
  slug: string
  title: unknown
  excerpt?: unknown
  markdown?: unknown
  category?: string | null
  tags?: string[] | null
  publishedAt?: string | null
  vaultPath?: string | null
  aliases?: string[] | null
}

export function presetGraph(posts: EditorialPost[]) {
  return buildGraph(posts.map(post => ({
    ...post,
    title: { en: post.title.en, 'zh-CN': post.title.zh },
    excerpt: { en: post.excerpt.en, 'zh-CN': post.excerpt.zh },
  })), [])
}

function buildGraph(notes: GraphNote[], mediaItems: VaultItem[]): KnowledgeGraphData {
  const postItems = notes.map(note => ({
    slug: note.slug,
    path: note.vaultPath || note.slug + '.md',
    url: '/news/' + encodeURIComponent(note.slug),
    aliases: [
      note.slug,
      ...(note.aliases || []),
      ...Object.values(note.title as unknown as TextMap).filter((value): value is string => typeof value === 'string' && !!value),
    ],
  }))
  const lookup = vaultIndex([...postItems, ...mediaItems])

  const edgeKeys = new Set<string>()
  const edges: GraphEdge[] = []
  const referencedFiles = new Set<string>()
  function addEdge(source: string, target: string, kind: 'post' | 'file') {
    const key = source + '\u0000' + target
    if (edgeKeys.has(key)) return
    edgeKeys.add(key)
    edges.push({ source, target, kind })
    if (kind === 'file') referencedFiles.add(target)
  }

  for (const [index, note] of notes.entries()) {
    const source = 'post:' + note.slug
    const texts = (note.markdown || {}) as TextMap
    const directFiles = new Set<string>()
    for (const locale of Object.keys(texts) as Locale[]) {
      const text = texts[locale]
      if (!text) continue
      if (text.includes('[')) {
        for (const ref of publicReferences(text)) {
          const item = lookup(postItems[index].path, ref.target)
          if (!item) continue
          if (item.slug) {
            if (item.slug !== note.slug) addEdge(source, 'post:' + item.slug, 'post')
          } else if (item.filename) {
            addEdge(source, 'file:' + item.filename, 'file')
          }
        }
      }
      for (const item of mediaItems) {
        if (item.filename && item.url && text.includes(item.url)) directFiles.add(item.filename)
      }
    }
    for (const filename of directFiles) addEdge(source, 'file:' + filename, 'file')
  }

  const nodes: GraphNode[] = []
  for (const note of notes) {
    const title = localized(note.title)
    const excerpt = localized(note.excerpt)
    nodes.push({
      id: 'post:' + note.slug,
      kind: 'post',
      slug: note.slug,
      title: { en: title.en || note.slug, zh: title.zh || title.en || note.slug },
      excerpt,
      category: note.category || 'product',
      tags: note.tags || [],
      url: '/news/' + encodeURIComponent(note.slug),
      publishedAt: note.publishedAt || null,
    })
  }
  for (const item of mediaItems) {
    if (!item.filename || !referencedFiles.has('file:' + item.filename)) continue
    const alt = typeof item.alt === 'string' && item.alt.trim() ? item.alt.trim() : item.filename
    nodes.push({
      id: 'file:' + item.filename,
      kind: 'file',
      filename: item.filename,
      title: { en: alt, zh: alt },
      url: item.url,
      mime: item.mime,
      size: item.size,
    })
  }

  return {
    nodes,
    edges,
    postCount: notes.length,
    fileCount: referencedFiles.size,
  }
}
