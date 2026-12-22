import type { Locale } from '@/lib/i18n'
import { BLOG_CATEGORIES, type BlogCategorySlug } from '@/config/site'

export type PostCategory = BlogCategorySlug

export interface VaultAsset {
  url: string
  mime?: string
  alt?: string
  filename?: string
  size?: number
  excerpt?: { en: string; zh: string }
}

export interface VaultLink {
  slug: string
  title: { en: string; zh: string }
  excerpt?: { en: string; zh: string }
}

export interface EditorialPost {
  updated?: string
  issued?: string
  backlinks?: VaultLink[]
  links?: VaultLink[]
  embeds?: VaultAsset[]
  markdown?: Partial<Record<Locale, string | null>>
  coverStyle?: import('@/payload-types').Post['coverStyle']
  cover?: string | null
  body?: Partial<Record<Locale, import('@/payload-types').Post['body']>> | null
  slug: string
  category: PostCategory
  publishedAt: string
  readingMinutes: number
  featured?: boolean
  series?: string
  seriesOrder?: number
  passwordProtected?: boolean
  passwordHint?: string
  authors?: Array<{ id:number; name:string; listed?:boolean|null; position?:string|null; photo?:string|null }>
  author: string
  tags: string[]
  accentHue: number
  localizedTitles?: Partial<Record<Locale, string>>
  title: { en: string; zh: string }
  excerpt: { en: string; zh: string }
  sections: Array<{
    heading: { en: string; zh: string }
    paragraphs: { en: string[]; zh: string[] }
  }>
  relatedStudy?: string
}

export function getCategoryLabel(locale: Locale, slug: 'all' | PostCategory): string {
  if (slug === 'all') {
    const allMap: Record<Locale, string> = {
      en: 'All',
      'zh-CN': '全部',
      'zh-TW': '全部',
      ja: 'すべて',
      de: 'Alle',
      fr: 'Tout',
      es: 'Todo',
    }
    return allMap[locale]
  }
  const found = BLOG_CATEGORIES.find((c) => c.slug === slug)
  return found ? found.labels[locale] : slug
}

export function pickPostLocale(locale: Locale): 'zh' | 'en' {
  return locale.startsWith('zh') ? 'zh' : 'en'
}
