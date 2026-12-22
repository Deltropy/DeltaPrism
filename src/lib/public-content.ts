import { releasedProducts } from './product-publishing'
import { presetPath } from '../config/preset-pages'
import { visibleAnnouncements, type PublicAnnouncement } from './announcements'
import { visiblePosts } from './posts-visibility'
import { demo } from './preset'
import { presetVaultBody, vaultBody } from './content/vault-body'
import { reports, reportIndex } from './content/reports'
import { cache } from 'react'
import { getPayload } from 'payload'
import config from '@/payload.config'
import type { Locale } from './i18n'
import type { Member, Post, SiteSetting } from '@/payload-types'
import { getAllEditorialPosts, getEditorialPost } from './content/preset-posts'
import type { EditorialPost } from './content/posts'

// Payload's local API returns locale maps for locale=all, but its generated fields describe one locale.
function localized<T>(value: T): Partial<Record<Locale, T>> {
  return value && typeof value === 'object' ? value as Partial<Record<Locale, T>> : {}
}

export const cms = cache(async () => process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('build:build@') ? getPayload({ config }) : null)
export const settings = cache(async (): Promise<Partial<SiteSetting>> => {
  const client = await cms()
  if (!client) return {}
  const doc = await client.findGlobal({ slug: 'site-settings', depth: 0 })
  // Invite codes are staff-only; never forward them into public client props.
  const publicSettings = { ...doc } as Partial<SiteSetting> & { registrationInviteCode?: unknown }
  delete publicSettings.registrationInviteCode
  if(doc.products) publicSettings.products = releasedProducts(doc.products)
  return publicSettings
})

function profile(person: Member) {
  const {id,name,position,listed,avatar} = person
  return {id,name,position,listed,photo:typeof avatar === 'object' ? avatar?.url : null}
}

export async function members() {
  const client = await cms()
  if (!client) return []
  const {docs} = await client.find({collection:'members',depth:1,pagination:false,
    where:{listed:{equals:true}},sort:['priority','name']})
  return docs.map(person=>({...profile(person),bio:person.bio,website:person.website}))
}

export const pages = cache(async () => {
  const client = await cms()
  if (!client) return []
  const { docs } = await client.find({
    collection: 'pages', locale: 'all', pagination: false, depth: 0,
    where: { _status: { equals: 'published' } },
    select: { title: true, slug: true, description: true, updatedAt: true },
  })
  return docs.map(doc => {
    const title = localized(doc.title)
    const description = localized(doc.description)
    const en = title.en || title['zh-CN'] || doc.slug
    return {
      slug: doc.slug, path: demo && presetPath(doc.slug) || null, updatedAt: doc.updatedAt,
      title: { en, zh: title['zh-CN'] || en },
      description: { en: description.en || description['zh-CN'] || '', zh: description['zh-CN'] || description.en || '' },
    }
  })
})

export const articles = cache(async (): Promise<EditorialPost[]> => {
  const client = await cms()
  if (!client && !demo) return []
  if (!client) return [...getAllEditorialPosts(), ...reportIndex].sort((a,b) => b.publishedAt.localeCompare(a.publishedAt))
  const { docs } = await client.find({
    collection: 'posts', locale: 'all', pagination: false, depth: 1, sort: '-publishedAt',
    select: {
      author: true, tags: true, readingMinutes: true, title: true, excerpt: true, slug: true, category: true,
      publishedAt: true, createdAt: true, updatedAt: true, featured: true, coverStyle: true, cover: true,
      series: true, seriesOrder: true, passwordProtected: true, passwordHint: true,
    },
    where: visiblePosts(), draft: false,
  })
  const org = (await settings()).organization || (demo ? 'Deltropy' : 'My Site')
  return docs.map(doc => {
    const ext = doc as unknown as {
      series?: string | null
      seriesOrder?: number | null
      passwordProtected?: boolean | null
      passwordHint?: string | null
    }
    const sample = !demo ? undefined : getEditorialPost(doc.slug) ?? reportIndex.find(p => p.slug === doc.slug)
    const title = localized(doc.title)
    const summary = localized(doc.excerpt)
    const en = title.en || title['zh-CN'] || doc.slug
    const rawExcerpt = summary.en || summary['zh-CN'] || ''
    const isLocked = Boolean(ext.passwordProtected)
    return {
      updated: doc.updatedAt, issued: doc.publishedAt || doc.createdAt, slug: doc.slug, category: doc.category || 'product',
      publishedAt: (doc.publishedAt || doc.createdAt).slice(0,10),
      localizedTitles: title, title: { en, zh: title['zh-CN'] || en },
      excerpt: isLocked
        ? { en: 'This article is password-protected.', zh: '本文已加密，输入密码后可查看完整内容。' }
        : { en: rawExcerpt, zh: summary['zh-CN'] || rawExcerpt },
      author: doc.author || sample?.author || org, featured: !!doc.featured,
      series: (typeof ext.series === 'string' && ext.series.trim()) || sample?.series,
      seriesOrder: typeof ext.seriesOrder === 'number' ? ext.seriesOrder : sample?.seriesOrder,
      passwordProtected: isLocked,
      passwordHint: typeof ext.passwordHint === 'string' && ext.passwordHint.trim() ? ext.passwordHint.trim() : undefined,
      tags: doc.tags ?? sample?.tags ?? [], accentHue: sample?.accentHue ?? 210,
      readingMinutes: doc.readingMinutes ?? sample?.readingMinutes ?? 1, relatedStudy: sample?.relatedStudy,
      sections: [], coverStyle: doc.coverStyle ?? sample?.coverStyle, cover: (typeof doc.cover === 'object' ? doc.cover?.url : null) ?? sample?.cover ?? null,
    }
  })
})

export const articleMeta = cache(async (slug: string) => {
  const client = await cms()
  if (!client && !demo) return null
  if (!client) {
    const sample = getEditorialPost(slug) ?? reportIndex.find(p => p.slug === slug)
    return sample ? { title: sample.title, excerpt: sample.excerpt } : null
  }
  const { docs: [doc] } = await client.find({
    collection: 'posts', locale: 'all', depth: 0, limit: 1, draft: false,
    select: { title: true, excerpt: true, slug: true },
    where: { and: [{ slug: { equals: slug } }, visiblePosts()] },
  })
  if (!doc) return null
  const title = localized(doc.title)
  const summary = localized(doc.excerpt)
  const en = title.en || title['zh-CN'] || doc.slug
  const excerpt = summary.en || summary['zh-CN'] || ''
  return {
    title: { en, zh: title['zh-CN'] || en },
    excerpt: { en: excerpt, zh: summary['zh-CN'] || excerpt },
  }
})

export async function articleProtection(slug: string): Promise<{
  passwordProtected: boolean
  passwordHash?: string | null
  passwordHint?: string | null
}> {
  const client = await cms()
  if (!client) return { passwordProtected: false }
  const { docs: [doc] } = await client.find({
    collection: 'posts',
    depth: 0,
    limit: 1,
    draft: false,
    overrideAccess: true,
    where: { and: [{ slug: { equals: slug } }, visiblePosts()] },
  })
  const ext = doc as unknown as {
    passwordProtected?: boolean | null
    passwordHash?: string | null
    passwordHint?: string | null
  } | undefined
  if (!ext?.passwordProtected || !ext.passwordHash) return { passwordProtected: false }
  return {
    passwordProtected: true,
    passwordHash: ext.passwordHash,
    passwordHint: ext.passwordHint,
  }
}

export async function articleBody(slug: string, preloadedPosts?: EditorialPost[], unlocked = false) {
  const client = await cms()
  if (!client && !demo) return {}
  if (!client) {
    const all = [...getAllEditorialPosts(), ...reports]
    return presetVaultBody(slug, all)
  }
  if (!unlocked) {
    const protection = await articleProtection(slug)
    if (protection.passwordProtected) return {}
  }
  const [{ docs: [doc] }, vault] = await Promise.all([
    client.find({
      collection: 'posts', locale: 'all', depth: 2, limit: 1, draft: false,
      select: { authors: true, body: true },
      where: { and: [{ slug: { equals: slug } }, visiblePosts()] },
    }),
    vaultBody(client, slug, preloadedPosts ?? articles()),
  ])
  const authors = doc?.authors?.flatMap(person => typeof person === 'object' && person ? [profile(person)] : [])
  return { authors, body: localized<Post['body']>(doc?.body), ...vault }
}

export const announcements = cache(async (): Promise<PublicAnnouncement[]> => {
  const client = await cms()
  if (!client) return []
  const { docs } = await client.find({
    collection: 'announcements', locale: 'all', pagination: false, depth: 0,
    where: visibleAnnouncements(), sort: ['-publishedAt','-createdAt'],
    select: {title:true,href:true},
  })
  return docs.map(doc => ({ id:doc.id, titles:localized(doc.title), href:doc.href }))
})
