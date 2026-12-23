import { settings } from '@/lib/public-content'
import { siteUrl } from '@/lib/preset'
import type { MetadataRoute } from 'next'

export const dynamic = 'force-dynamic'

export default async function robots(): Promise<MetadataRoute.Robots> {
  const base = siteUrl(await settings())
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/console', '/api/'] },
    sitemap: base + '/sitemap.xml',
    host: base,
  }
}
