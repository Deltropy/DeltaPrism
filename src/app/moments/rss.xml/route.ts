import { moments, renderMomentsRss } from '@/lib/moments'
import { settings } from '@/lib/public-content'
import { demo, siteUrl } from '@/lib/preset'
import { siteTitle } from '@/lib/site-metadata'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const langParam = new URL(request.url).searchParams.get('lang')
  const lang = langParam?.startsWith('zh') ? 'zh' : 'en'
  const [items, site] = await Promise.all([moments(), settings()])
  const base = siteUrl(site)
  const name = siteTitle(site, lang === 'zh' ? 'zh-CN' : 'en', demo)
  return new Response(renderMomentsRss(items, base, name, lang), {
    headers: {
      'content-type': 'application/rss+xml; charset=utf-8',
      'cache-control': 'public, max-age=300',
    },
  })
}
