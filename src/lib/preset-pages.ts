import { notFound } from 'next/navigation'
import { FEEDS_INTRO, pageData } from '../config/preset-pages'
import { LOCALES, type Locale } from './i18n'
import { demo, replaceDefaultOrigin } from './preset'
import { cms } from './public-content'
import type { Member, Page } from '@/payload-types'
import type { SidebarAuthor } from '@/components/news/article-sidebar'
import type { DeveloperLink } from '@/app/(frontend)/developers/guide'

export type PageContent = Pick<Page, 'layout' | 'title' | 'description'>
export type Translations = Partial<Record<Locale, PageContent>> & { en: PageContent }
export type DeveloperDocResult = {
  page: Translations
  authors: SidebarAuthor[]
  author?: string
}

function mapAuthors(raw: unknown): SidebarAuthor[] {
  if (!Array.isArray(raw)) return []
  const list: SidebarAuthor[] = []
  for (const item of raw) {
    if (item && typeof item === 'object' && 'id' in item && 'name' in item) {
      const m = item as Member
      list.push({
        id: m.id,
        name: m.name,
        position: m.position,
        listed: m.listed,
        photo: typeof m.avatar === 'object' ? m.avatar?.url : null,
      })
    }
  }
  return list
}

function mapPageTranslations(doc: Page): Translations {
  function value<T>(field: T, locale: Locale): T {
    if (!field || typeof field !== 'object') return field
    const map = field as Partial<Record<Locale, T>>
    return map[locale] ?? map.en ?? map['zh-CN'] ?? field
  }
  const translated = (locale: Locale): PageContent => ({
    title: value(doc.title, locale),
    description: value(doc.description, locale),
    layout: doc.layout?.map(block => {
      if (block.blockType === 'richContent') return { ...block, content: value(block.content, locale) }
      if (block.blockType === 'hero') return { ...block, headline: value(block.headline, locale), subheadline: value(block.subheadline, locale) }
      return { ...block, heading: value(block.heading, locale), caption: value(block.caption, locale) }
    }),
  })
  const pages: Translations = { en: translated('en') }
  for (const locale of LOCALES) {
    if (locale !== 'en' && (doc.title as unknown as Partial<Record<Locale, string>>)?.[locale]) {
      pages[locale] = translated(locale)
    }
  }
  return pages
}

export async function listDeveloperDocs(): Promise<DeveloperLink[]> {
  const client = await cms()
  if (!client) return []
  try {
    const { docs } = await client.find({
      collection: 'pages',
      locale: 'all',
      depth: 0,
      draft: false,
      pagination: false,
      where: {
        and: [
          { _status: { equals: 'published' } },
          { section: { equals: 'developer' } },
        ],
      },
      select: { slug: true, title: true },
    })
    return docs.map((doc) => {
      const titles = (doc.title && typeof doc.title === 'object' ? doc.title : {}) as Partial<Record<Locale, string>>
      const en = titles.en || titles['zh-CN'] || doc.slug
      return {
        href: '/developers/' + encodeURIComponent(doc.slug),
        label: { en, zh: titles['zh-CN'] || en },
      }
    })
  } catch {
    return []
  }
}

export async function readDeveloperDoc(slug: string): Promise<DeveloperDocResult | null> {
  const client = await cms()
  if (!client) return null
  try {
    const { docs: [doc] } = await client.find({
      collection: 'pages',
      locale: 'all',
      depth: 2,
      limit: 1,
      draft: false,
      where: {
        and: [
          { slug: { equals: slug } },
          { section: { equals: 'developer' } },
          { _status: { equals: 'published' } },
        ],
      },
    })
    if (!doc) return null
    const extra = doc as unknown as { authors?: unknown; author?: string | null }
    return {
      page: mapPageTranslations(doc),
      authors: mapAuthors(extra.authors),
      author: extra.author || undefined,
    }
  } catch {
    return null
  }
}

const LEGACY_FEEDS_INTRO = {
  en: 'Read posts and releases without an account. Examples use the default local port. Substitute your deployed origin.',
  'zh-CN': '无需账号即可读取文章与版本更新。示例使用本地默认端口，部署后替换为实际域名。',
} as const

export function withFeedsOrigin(page: Translations, baseUrl: string): Translations {
  const localized = replaceDefaultOrigin(page, baseUrl)
  for (const [locale, content] of Object.entries(localized)) {
    if (!content) continue
    const legacy = LEGACY_FEEDS_INTRO[locale as keyof typeof LEGACY_FEEDS_INTRO] ?? LEGACY_FEEDS_INTRO.en
    const current = FEEDS_INTRO[locale as keyof typeof FEEDS_INTRO] ?? FEEDS_INTRO.en
    if (content.description === legacy) content.description = current
  }
  return localized
}

export async function readPresetPage(key: string): Promise<Translations> {
  const client = demo && await cms()
  const fallback = { en: pageData(key, 0), 'zh-CN': pageData(key, 1) }
  if (!client) return fallback
  const { docs: [doc] } = await client.find({
    collection: 'pages', locale: 'all', limit: 1, depth: 0, draft: false,
    where: { slug: { equals: fallback.en.slug } },
  })
  // Older deployments can still serve the built-in guide before the first seed.
  if (!doc) return fallback
  if (doc._status !== 'published') notFound()
  const translated = (locale: Locale): PageContent => {
    // Payload types describe a single locale even when querying all translations.
    function value<T>(field: T): T {
      if (!field || typeof field !== 'object') return field
      const map = field as Partial<Record<Locale,T>>
      return map[locale] ?? map.en ?? map['zh-CN'] ?? field
    }
    return {
      title: value(doc.title), description: value(doc.description),
      layout: doc.layout?.map(block => {
        if (block.blockType === 'richContent') return { ...block, content: value(block.content) }
        if (block.blockType === 'hero') return { ...block, headline: value(block.headline), subheadline: value(block.subheadline) }
        return { ...block, heading: value(block.heading), caption: value(block.caption) }
      }),
    }
  }
  const pages: Translations = { en: translated('en') }
  for (const locale of LOCALES) {
    if (locale !== 'en' && (doc.title as unknown as Partial<Record<Locale,string>>)[locale]) pages[locale] = translated(locale)
  }
  return pages
}

export async function readPresetGuide(key: string): Promise<DeveloperDocResult & { extraDocs: DeveloperLink[] }> {
  const [page, extraDocs] = await Promise.all([readPresetPage(key), listDeveloperDocs()])
  const client = demo && await cms()
  if (!client) return { page, authors: [], extraDocs }
  try {
    const slug = pageData(key, 0).slug
    const { docs: [doc] } = await client.find({
      collection: 'pages', depth: 2, limit: 1, draft: false,
      where: { slug: { equals: slug } },
      select: { authors: true, author: true } as never,
    })
    const extra = doc as unknown as { authors?: unknown; author?: string | null } | undefined
    return {
      page,
      authors: mapAuthors(extra?.authors),
      author: extra?.author || undefined,
      extraDocs,
    }
  } catch {
    return { page, authors: [], extraDocs }
  }
}
