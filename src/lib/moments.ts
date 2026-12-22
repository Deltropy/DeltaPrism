import { cache } from 'react'
import { demo } from './preset'
import { cms, settings } from './public-content'
import type { Locale } from './i18n'

export type PublicMoment = {
  id: string
  content: { en: string; zh: string }
  tags: string[]
  media: Array<{ url: string; alt: string }>
  author: string
  authors?: Array<{ id: number; name: string; listed?: boolean | null; photo?: string | null }>
  pinned: boolean
  publishedAt: string
}

const PRESET_MOMENTS: PublicMoment[] = [
  {
    id: 'preset-moment-1',
    content: {
      en: 'Shipped **DeltaPrism v0.1.9** with Minimal Tiles homepage mode, versioned independent landing releases, and per-product “New” marks.',
      zh: '发布了 **DeltaPrism v0.1.9**：支持「简约平铺」首页、独立落地页版本化发布与回滚，以及可按需开启的橙色非衬线「新」字样。',
    },
    tags: ['DeltaPrism', 'Release'],
    media: [],
    author: 'Deltropy',
    pinned: true,
    publishedAt: '2026-12-21T16:00:00.000Z',
  },
  {
    id: 'preset-moment-2',
    content: {
      en: 'Argus dual-loop architecture notes and interactive research walkthrough are live at [/product/argus](/product/argus).',
      zh: 'Argus 双循环架构说明与交互式调研演示已上线：[/product/argus](/product/argus)。',
    },
    tags: ['Argus', 'Research'],
    media: [],
    author: 'Deltropy',
    pinned: false,
    publishedAt: '2026-12-20T10:30:00.000Z',
  },
]

function localized(value: unknown): Partial<Record<Locale, string>> {
  return value && typeof value === 'object' ? (value as Partial<Record<Locale, string>>) : {}
}

export const moments = cache(async (): Promise<PublicMoment[]> => {
  const client = await cms()
  if (!client) return demo ? PRESET_MOMENTS : []
  try {
    const now = new Date().toISOString()
    const { docs } = await client.find({
      collection: 'moments' as never,
      locale: 'all',
      depth: 1,
      pagination: false,
      sort: '-publishedAt',
      where: {
        and: [
          { published: { equals: true } },
          { publishedAt: { less_than_equal: now } },
        ],
      },
      overrideAccess: true,
    })
    const org = (await settings()).organization || (demo ? 'Deltropy' : 'My Site')
    const mapped: PublicMoment[] = (docs as Array<Record<string, unknown>>).map((doc) => {
      const textMap = localized(doc.content)
      const en = (textMap.en || textMap['zh-CN'] || '').trim()
      const zh = (textMap['zh-CN'] || en).trim()
      const rawMedia = Array.isArray(doc.media) ? doc.media : []
      const media = rawMedia.flatMap((item) => {
        if (!item || typeof item !== 'object') return []
        const rec = item as { url?: string | null; alt?: string | null }
        return rec.url ? [{ url: rec.url, alt: rec.alt || '' }] : []
      })
      const rawAuthors = Array.isArray(doc.authors) ? doc.authors : []
      const authors = rawAuthors.flatMap((person) => {
        if (!person || typeof person !== 'object' || !('id' in person)) return []
        const p = person as { id: number; name?: string; listed?: boolean | null; avatar?: { url?: string | null } | null }
        if (!p.name) return []
        return [{ id: p.id, name: p.name, listed: p.listed, photo: typeof p.avatar === 'object' ? p.avatar?.url : null }]
      })
      const author =
        authors.map((a) => a.name).join(', ') ||
        (typeof doc.author === 'string' && doc.author.trim()) ||
        org
      const tags = Array.isArray(doc.tags) ? doc.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0) : []
      const publishedAt =
        typeof doc.publishedAt === 'string' && doc.publishedAt
          ? doc.publishedAt
          : typeof doc.createdAt === 'string'
            ? doc.createdAt
            : new Date().toISOString()
      return {
        id: String(doc.id),
        content: { en, zh },
        tags,
        media,
        author,
        authors: authors.length ? authors : undefined,
        pinned: Boolean(doc.pinned),
        publishedAt,
      }
    })
    if (!mapped.length && demo) return PRESET_MOMENTS
    return mapped.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.publishedAt.localeCompare(a.publishedAt))
  } catch {
    return demo ? PRESET_MOMENTS : []
  }
})

function xmlEscape(text: string) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function renderMomentsRss(
  items: PublicMoment[],
  base: string,
  siteName: string,
  lang: 'en' | 'zh' = 'en',
): string {
  const origin = base.replace(/\/$/, '')
  const entries = items
    .map((item) => {
      const body = item.content[lang] || item.content.en || item.content.zh
      const title = body.replace(/[#*_`[\]()]/g, '').slice(0, 80) || (lang === 'zh' ? '动态瞬间' : 'Moment')
      const link = `${origin}/moments#moment-${encodeURIComponent(item.id)}`
      const cats = item.tags.map((t) => `<category>${xmlEscape(t)}</category>`).join('')
      return `    <item>
      <title>${xmlEscape(title)}</title>
      <link>${xmlEscape(link)}</link>
      <guid isPermaLink="false">${xmlEscape(link)}</guid>
      <pubDate>${new Date(item.publishedAt).toUTCString()}</pubDate>
      <description>${xmlEscape(body)}</description>
      ${cats}
    </item>`
    })
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xmlEscape(siteName)} — ${lang === 'zh' ? '动态瞬间' : 'Moments'}</title>
    <link>${xmlEscape(origin)}/moments</link>
    <atom:link href="${xmlEscape(origin)}/moments/rss.xml${lang === 'zh' ? '?lang=zh' : ''}" rel="self" type="application/rss+xml" />
    <description>${xmlEscape(lang === 'zh' ? `${siteName} 的短动态与研发速记` : `Short updates and notes from ${siteName}`)}</description>
    <language>${lang === 'zh' ? 'zh-CN' : 'en'}</language>
${entries}
  </channel>
</rss>
`
}
