import { BLOG_CATEGORIES, type BlogCategorySlug } from '@/config/categories'

export const topics = BLOG_CATEGORIES.map(({ slug, labels }) => ({
  slug, labels, field: ('receive_' + slug) as `receive_${BlogCategorySlug}`,
}))
export const subscriberSelect = {
  email:true,locale:true,active:true,requested:true,createdAt:true,featuredOnly:true,
  ...Object.fromEntries(topics.map(topic=>[topic.field,true])),
} as const

export type Preferences = {
  categories: BlogCategorySlug[]
  featuredOnly: boolean
  locale: 'zh-CN' | 'zh-TW' | 'en'
}
type Stored = Partial<Record<`receive_${BlogCategorySlug}` | 'featuredOnly', boolean | null>> & { locale?: string | null }

export function readPreferences(sub: Stored): Preferences {
  return {
    categories: topics.filter(item => sub[item.field] !== false).map(item => item.slug),
    featuredOnly: sub.featuredOnly === true,
    locale: sub.locale === 'zh-TW' || sub.locale === 'zh-CN' ? sub.locale : 'en',
  }
}

export function preferenceFields(body: Record<string, unknown>, legacy = false): (Stored & { locale: Preferences['locale'] }) | null {
  const values = legacy && body.categories === undefined ? topics.map(topic => topic.slug) : body.categories
  if (!Array.isArray(values) || !values.length || values.length > topics.length ||
    new Set(values).size !== values.length || values.some(value => !topics.some(item => item.slug === value))) return null
  if (body.featuredOnly !== undefined && typeof body.featuredOnly !== 'boolean') return null
  if (!legacy && body.locale !== 'zh-CN' && body.locale !== 'zh-TW' && body.locale !== 'en') return null
  return {
    ...Object.fromEntries(topics.map(item => [item.field, values.includes(item.slug)])),
    featuredOnly: body.featuredOnly === true,
    locale: body.locale === 'zh-CN' || body.locale === 'zh-TW' ? body.locale : 'en',
  }
}

export function wantsPost(sub: Stored, post: { category?: BlogCategorySlug | null; featured?: boolean | null }) {
  return (!sub.featuredOnly || !!post.featured) && sub[`receive_${post.category || 'product'}`] !== false
}
