import { articles, pages, settings } from '@/lib/public-content'
import { liveProducts, productPath } from "@/lib/products"
import { siteUrl, demo } from '@/lib/preset'
import { staticPaths } from '@/lib/sitemap'
import type { MetadataRoute } from 'next'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site=await settings()
  const base = siteUrl(site)
  const paths:string[]=staticPaths().filter(path=>!path.startsWith('/product/') && path!=='/products/cli')
  paths.push(...liveProducts(site,demo).filter(p=>p.listed).map(p=>productPath(p.slug)))
  const now = new Date()
  const entries: MetadataRoute.Sitemap = paths.map(path => ({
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
