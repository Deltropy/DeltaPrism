import type { EditorialPost } from './content/posts'

export type PostSeries = {
  name: string
  slug: string
  posts: EditorialPost[]
}

export function seriesSlug(name: string): string {
  const trimmed = name.trim()
  const ascii = trimmed
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return ascii || encodeURIComponent(trimmed)
}

function compareSeriesOrder(a: EditorialPost, b: EditorialPost): number {
  const ao = typeof a.seriesOrder === 'number' && Number.isFinite(a.seriesOrder) ? a.seriesOrder : Number.MAX_SAFE_INTEGER
  const bo = typeof b.seriesOrder === 'number' && Number.isFinite(b.seriesOrder) ? b.seriesOrder : Number.MAX_SAFE_INTEGER
  if (ao !== bo) return ao - bo
  return a.publishedAt.localeCompare(b.publishedAt)
}

export function groupSeries(posts: EditorialPost[]): PostSeries[] {
  const map = new Map<string, { name: string; posts: EditorialPost[] }>()
  for (const post of posts) {
    const name = post.series?.trim()
    if (!name) continue
    const slug = seriesSlug(name)
    const entry = map.get(slug)
    if (entry) entry.posts.push(post)
    else map.set(slug, { name, posts: [post] })
  }
  return Array.from(map.entries())
    .map(([slug, value]) => ({
      name: value.name,
      slug,
      posts: [...value.posts].sort(compareSeriesOrder),
    }))
    .sort((a, b) => b.posts.length - a.posts.length || a.name.localeCompare(b.name))
}

export function findSeriesBySlug(posts: EditorialPost[], slug: string): PostSeries | null {
  let decoded = slug
  try { decoded = decodeURIComponent(slug) } catch {}
  const target = seriesSlug(decoded)
  return groupSeries(posts).find((s) => s.slug === slug || s.slug === decoded || s.slug === target) ?? null
}

export function seriesForPost(posts: EditorialPost[], post: EditorialPost) {
  const name = post.series?.trim()
  if (!name) return null
  const found = findSeriesBySlug(posts, seriesSlug(name))
  if (!found || found.posts.length < 1) return null
  const index = found.posts.findIndex((p) => p.slug === post.slug)
  return { ...found, index }
}
