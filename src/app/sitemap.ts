import { articles, pages, settings } from '@/lib/public-content'
import { siteUrl } from '@/lib/preset'
import { staticPaths } from '@/lib/sitemap'
import type { MetadataRoute } from 'next'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl(await settings())
  const now = new Date()
  const entries: MetadataRoute.Sitemap = staticPaths().map(path => ({
    url: base + path, lastModified: now, changeFrequency: path === '/' ? 'daily' : 'weekly', priority: path === '/' ? 1 : 0.7,
  }))
  const seenTags = new Set<string>()
  for (const post of await articles()) {
    entries.push({ url: `${base}/news/${post.slug}`, lastModified: post.updated || post.issued, changeFrequency: 'weekly', priority: 0.6 })
    for (const tag of post.tags) {
      const key = tag.toLowerCase()
      if (seenTags.has(key)) continue
      seenTags.add(key)
      entries.push({ url: `${base}/news/tag/${encodeURIComponent(tag)}`, lastModified: now, changeFrequency: 'weekly', priority: 0.4 })
    }
  }
  for (const page of await pages()) {
    if (page.path) continue
    entries.push({ url: `${base}/p/${page.slug}`, lastModified: page.updatedAt, changeFrequency: 'weekly', priority: 0.5 })
  }
  return entries
}
