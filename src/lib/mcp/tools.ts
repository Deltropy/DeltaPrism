import { scopeTools } from './scope'
import type { McpAuthResult } from './auth'
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import type { Field, Payload, Where } from 'payload'
import { APP_VERSION } from '@/config/version'
import { registerProductTools } from './product-tools'
import { registerMomentsTools } from './moments-tools'
import { registerExtraMcpTools } from './extra-tools'

const LOCALES = ['en', 'zh-CN', 'zh-TW', 'ja', 'de', 'fr', 'es'] as const
const CATEGORIES = ['product', 'organization', 'science', 'research', 'publication'] as const
const COVER_STYLES = ['auto', 'mist', 'sunrise', 'ocean', 'dusk'] as const
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const MAIL_KEYS = ['enabled', 'host', 'port', 'secure', 'username', 'password', 'sender', 'senderName', 'notify'] as const

type ToolResult = { content: { type: 'text'; text: string }[]; isError?: boolean }
const ok = (value: unknown): ToolResult => ({ content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] })
const fail = (message: string): ToolResult => ({ content: [{ type: 'text', text: message }], isError: true })

function errorMessage(error: unknown) {
  if (error && typeof error === 'object') {
    const candidate = error as { message?: unknown; data?: { errors?: { message?: string }[] } }
    if (Array.isArray(candidate.data?.errors) && candidate.data.errors.length) {
      const messages = candidate.data.errors.map(item => item?.message).filter(Boolean)
      if (messages.length) return messages.join('; ')
    }
    if (typeof candidate.message === 'string') return candidate.message
  }
  return 'Unknown error'
}

function slugify(value: string) {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80)
}

function parseDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

function mediaRef(value: unknown) {
  if (value && typeof value === 'object') {
    const media = value as { id?: unknown; url?: unknown; filename?: unknown }
    return { id: media.id ?? null, url: media.url ?? null, filename: media.filename ?? null }
  }
  return value ?? null
}

function postMetadata(doc: Record<string, unknown>) {
  return {
    id: doc.id, slug: doc.slug, status: doc._status ?? null,
    title: doc.title ?? null, excerpt: doc.excerpt ?? null,
    category: doc.category ?? null, tags: doc.tags ?? [], aliases: doc.aliases ?? [],
    author: doc.author ?? null, authors: doc.authors ?? [], readingMinutes: doc.readingMinutes ?? null,
    featured: Boolean(doc.featured), coverStyle: doc.coverStyle ?? null, cover: mediaRef(doc.cover),
    publishedAt: doc.publishedAt ?? null, createdAt: doc.createdAt, updatedAt: doc.updatedAt,
    vaultPath: doc.vaultPath ?? null,
  }
}

function postDetails(doc: Record<string, unknown>) {
  return {
    ...postMetadata(doc),
    markdown: doc.markdown ?? null,
    body: doc.body ?? null,
    vaultMeta: doc.vaultMeta ?? null,
  }
}

function fieldNames(fields: Field[]): string[] {
  const names: string[] = []
  for (const field of fields) {
    if (field.type === 'tabs') {
      for (const tab of field.tabs) names.push(...fieldNames(tab.fields))
      continue
    }
    if (field.type === 'ui') continue
    if ('name' in field && typeof field.name === 'string' && field.name) names.push(field.name)
    if ('fields' in field && Array.isArray(field.fields)) names.push(...fieldNames(field.fields))
  }
  return names
}

function allowedKeys(payload: Payload, slug: 'site-settings' | 'mail-settings') {
  const global = payload.config.globals.find(item => item.slug === slug)
  return new Set(fieldNames(global?.fields ?? []))
}

function unknownKeys(patch: Record<string, unknown>, allowed: Set<string>) {
  return Object.keys(patch).filter(key => !allowed.has(key))
}

export function createMcpServer(payload: Payload,session?:Extract<McpAuthResult,{ok:true}>) {
  const server = new McpServer(
    { name: 'deltaprism', version: APP_VERSION },
    {
      instructions: 'Manage posts, pages, announcements, members, users, subscribers, media, webhooks, and site/mail settings of this DeltaPrism instance. Content fields (title, excerpt, markdown) are localized: pass locale on create/update and call get with locale "all" to read every language. Publishing may notify subscribers and webhooks.',
    },
  )

  if(session)scopeTools(server,payload,session)

  async function findPost(input: { id?: number; slug?: string }, locale: string | string[], draft = true) {
    if (input.id) {
      return await payload.findByID({ collection: 'posts', id: input.id, draft, locale: locale as never, depth: 1 }) as unknown as Record<string, unknown> | null
    }
    if (input.slug) {
      const { docs } = await payload.find({
        collection: 'posts', where: { slug: { equals: input.slug } }, limit: 1, draft, depth: 1, locale: locale as never,
      })
      return (docs[0] as unknown as Record<string, unknown>) || null
    }
    return null
  }

  async function uniqueSlug(desired: string) {
    let candidate = desired
    for (let index = 2; index < 1000; index++) {
      const { totalDocs } = await payload.count({ collection: 'posts', where: { slug: { equals: candidate } }, overrideAccess: true })
      if (!totalDocs) return candidate
      candidate = desired + '-' + index
    }
    return desired + '-' + Date.now().toString(36)
  }

  server.registerTool('posts_list', {
    title: 'List posts',
    description: 'List posts (published and drafts) with metadata: id, slug, titles, excerpts, category, tags, aliases, author, featured, cover, publishedAt, status and timestamps. Use posts_get for full Markdown/rich-text content.',
    inputSchema: {
      status: z.enum(['all', 'draft', 'published']).default('all').describe('Filter by publication status'),
      locale: z.enum([...LOCALES, 'all']).default('all').describe('Locale of localized fields, or "all" for every language'),
      limit: z.number().int().min(1).max(50).default(20),
      page: z.number().int().min(1).default(1),
      category: z.enum(CATEGORIES).optional(),
      tag: z.string().min(1).optional().describe('Only posts containing this tag'),
      search: z.string().min(1).optional().describe('Case-insensitive text search in title, excerpt and slug'),
      sort: z.string().default('-updatedAt').describe('Sort field, prefix with - for descending (e.g. -publishedAt, title)'),
    },
    annotations: { readOnlyHint: true },
  }, async (args) => {
    try {
      const where: Where = {}
      if (args.status !== 'all') where._status = { equals: args.status }
      if (args.category) where.category = { equals: args.category }
      if (args.tag) where.tags = { contains: args.tag }
      if (args.search?.trim()) {
        const query = args.search.trim()
        where.or = [{ title: { like: query } }, { excerpt: { like: query } }, { slug: { like: query } }]
      }
      const result = await payload.find({
        collection: 'posts', locale: args.locale as never, draft: true, depth: 0, where,
        limit: args.limit, page: args.page, sort: args.sort,
        select: {
          title: true, excerpt: true, slug: true, category: true, tags: true, aliases: true, author: true,
          readingMinutes: true, featured: true, coverStyle: true, cover: true, publishedAt: true,
          createdAt: true, updatedAt: true, _status: true, vaultPath: true,
        },
      })
      return ok({
        totalDocs: result.totalDocs, totalPages: result.totalPages, page: result.page, limit: result.limit,
        docs: result.docs.map(doc => postMetadata(doc as unknown as Record<string, unknown>)),
      })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('posts_get', {
    title: 'Get post',
    description: 'Read one post with full content (localized Markdown and rich-text body) and metadata. Identify the post by id or slug.',
    inputSchema: {
      id: z.number().int().positive().optional(),
      slug: z.string().min(1).optional(),
      locale: z.enum([...LOCALES, 'all']).default('all').describe('Locale of content fields, or "all" for every language'),
    },
    annotations: { readOnlyHint: true },
  }, async (args) => {
    try {
      if (!args.id && !args.slug) return fail('Provide either id or slug.')
      const doc = await findPost(args, args.locale)
      if (!doc) return fail('Post not found.')
      return ok(postDetails(doc))
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('posts_create', {
    title: 'Create post',
    description: 'Create a post with metadata and Markdown content. Localized fields (title, excerpt, markdown) are saved for the given locale; call posts_update with another locale to add a translation. Publishing notifies subscribers and webhooks when applicable.',
    inputSchema: {
      title: z.string().min(1).max(300),
      slug: z.string().regex(SLUG).optional().describe('URL slug (lowercase letters, numbers and hyphens). Generated from the title when omitted.'),
      locale: z.enum(LOCALES).default('en').describe('Locale for title, excerpt and markdown'),
      excerpt: z.string().max(4000).optional(),
      markdown: z.string().max(300000).optional().describe('Markdown body (preferred over rich text on the site)'),
      tags: z.array(z.string().min(1).max(60)).max(30).optional(),
      aliases: z.array(z.string().min(1).max(120)).max(30).optional(),
      category: z.enum(CATEGORIES).optional(),
      author: z.string().max(120).optional().describe('Fallback byline when no member authors are selected'),
      readingMinutes: z.number().int().min(1).max(240).optional(),
      featured: z.boolean().optional(),
      series: z.string().max(120).optional(),
      seriesOrder: z.number().int().min(1).optional(),
      passwordProtected: z.boolean().optional(),
      accessPassword: z.string().max(128).optional().describe('Write-only access password when passwordProtected is true'),
      passwordHint: z.string().max(160).optional(),
      notifySubscribers: z.boolean().optional().describe('Opt in to email on this initial publication. Defaults to false.'),
      coverStyle: z.enum(COVER_STYLES).optional(),
      cover: z.number().int().positive().optional().describe('Media library image ID'),
      publishedAt: z.string().optional().describe('ISO 8601 publication date; defaults to now when published'),
      status: z.enum(['draft', 'published']).default('draft'),
    },
  }, async (args) => {
    try {
      const data: Record<string, unknown> = {
        title: args.title,
        _status: args.status,
      }
      if (args.slug) {
        const { totalDocs } = await payload.count({ collection: 'posts', where: { slug: { equals: args.slug } }, overrideAccess: true })
        if (totalDocs) return fail(`Slug "${args.slug}" is already used by another post.`)
        data.slug = args.slug
      } else {
        data.slug = await uniqueSlug(slugify(args.title) || 'post-' + Date.now().toString(36))
      }
      if (args.excerpt !== undefined) data.excerpt = args.excerpt
      if (args.markdown !== undefined) data.markdown = args.markdown
      if (args.tags !== undefined) data.tags = args.tags
      if (args.aliases !== undefined) data.aliases = args.aliases
      if (args.category !== undefined) data.category = args.category
      if (args.author !== undefined) data.author = args.author
      if (args.readingMinutes !== undefined) data.readingMinutes = args.readingMinutes
      if (args.featured !== undefined) data.featured = args.featured
      if (args.series !== undefined) data.series = args.series
      if (args.seriesOrder !== undefined) data.seriesOrder = args.seriesOrder
      if (args.passwordProtected !== undefined) data.passwordProtected = args.passwordProtected
      if (args.accessPassword !== undefined) data.accessPassword = args.accessPassword
      if (args.passwordHint !== undefined) data.passwordHint = args.passwordHint
      if (args.notifySubscribers) data.notifySubscribers = true
      if (args.coverStyle !== undefined) data.coverStyle = args.coverStyle
      if (args.cover !== undefined) data.cover = args.cover
      if (args.publishedAt !== undefined) {
        const parsed = parseDate(args.publishedAt)
        if (!parsed) return fail('publishedAt must be a valid ISO 8601 date.')
        data.publishedAt = parsed
      } else if (args.status === 'published') {
        data.publishedAt = new Date().toISOString()
      }
      const created = await payload.create({
        collection: 'posts', locale: args.locale as never, draft: args.status === 'draft', data: data as never,
      })
      const doc = await findPost({ id: created.id }, 'all')
      return ok({ created: true, ...postDetails(doc || (created as unknown as Record<string, unknown>)) })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('posts_update', {
    title: 'Update post',
    description: 'Update a post by id or slug: metadata, Markdown content, translations (choose locale) and publication status. Fields left out stay unchanged; null clears optional metadata. Setting status "published" publishes immediately; "draft" saves a draft version (the live published version stays online until published again).',
    inputSchema: {
      id: z.number().int().positive().optional(),
      slug: z.string().min(1).optional().describe('Current slug of the post to update'),
      locale: z.enum(LOCALES).default('en').describe('Locale for title, excerpt and markdown'),
      title: z.string().min(1).max(300).optional(),
      newSlug: z.string().regex(SLUG).optional().describe('Rename the post slug'),
      excerpt: z.string().max(4000).nullable().optional(),
      markdown: z.string().max(300000).nullable().optional(),
      tags: z.array(z.string().min(1).max(60)).max(30).optional(),
      aliases: z.array(z.string().min(1).max(120)).max(30).optional(),
      category: z.enum(CATEGORIES).optional(),
      author: z.string().max(120).nullable().optional(),
      readingMinutes: z.number().int().min(1).max(240).nullable().optional(),
      featured: z.boolean().optional(),
      series: z.string().max(120).nullable().optional(),
      seriesOrder: z.number().int().min(1).nullable().optional(),
      passwordProtected: z.boolean().optional(),
      accessPassword: z.string().max(128).optional().describe('New access password (blank keeps current)'),
      passwordHint: z.string().max(160).nullable().optional(),
      notifySubscribers: z.boolean().optional().describe('Opt in to email on this initial publication. Defaults to false.'),
      coverStyle: z.enum(COVER_STYLES).nullable().optional(),
      cover: z.number().int().positive().nullable().optional().describe('Media library image ID, or null to remove'),
      publishedAt: z.string().nullable().optional().describe('ISO 8601 date, or null to clear'),
      status: z.enum(['draft', 'published']).optional().describe('Target publication status; defaults to the current status'),
    },
  }, async (args) => {
    try {
      if (!args.id && !args.slug) return fail('Provide either id or slug.')
      const existing = await findPost({ id: args.id, slug: args.slug }, 'all')
      if (!existing) return fail('Post not found.')
      const id = Number(existing.id)
      const currentStatus = existing._status === 'published' ? 'published' : 'draft'
      const targetStatus = args.status || currentStatus
      const data: Record<string, unknown> = { _status: targetStatus }
      if (args.title !== undefined) data.title = args.title
      if (args.excerpt !== undefined) data.excerpt = args.excerpt
      if (args.markdown !== undefined) data.markdown = args.markdown
      if (args.tags !== undefined) data.tags = args.tags
      if (args.aliases !== undefined) data.aliases = args.aliases
      if (args.category !== undefined) data.category = args.category
      if (args.author !== undefined) data.author = args.author
      if (args.readingMinutes !== undefined) data.readingMinutes = args.readingMinutes
      if (args.featured !== undefined) data.featured = args.featured
      if (args.series !== undefined) data.series = args.series
      if (args.seriesOrder !== undefined) data.seriesOrder = args.seriesOrder
      if (args.passwordProtected !== undefined) data.passwordProtected = args.passwordProtected
      if (args.accessPassword !== undefined) data.accessPassword = args.accessPassword
      if (args.passwordHint !== undefined) data.passwordHint = args.passwordHint
      if (args.notifySubscribers) data.notifySubscribers = true
      if (args.coverStyle !== undefined) data.coverStyle = args.coverStyle
      if (args.cover !== undefined) data.cover = args.cover
      if (args.newSlug !== undefined && args.newSlug !== existing.slug) {
        const { totalDocs } = await payload.count({ collection: 'posts', where: { slug: { equals: args.newSlug } }, overrideAccess: true })
        if (totalDocs) return fail(`Slug "${args.newSlug}" is already used by another post.`)
        data.slug = args.newSlug
      }
      if (args.publishedAt !== undefined) {
        if (args.publishedAt === null) data.publishedAt = null
        else {
          const parsed = parseDate(args.publishedAt)
          if (!parsed) return fail('publishedAt must be a valid ISO 8601 date.')
          data.publishedAt = parsed
        }
      } else if (targetStatus === 'published' && !existing.publishedAt) {
        data.publishedAt = new Date().toISOString()
      }
      await payload.update({
        collection: 'posts', id, locale: args.locale as never, draft: targetStatus !== 'published', data: data as never,
      })
      const doc = await findPost({ id }, 'all')
      return ok({ updated: true, ...postDetails(doc || {}) })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('posts_delete', {
    title: 'Delete post',
    description: 'Permanently delete a post by id or slug. This cannot be undone.',
    inputSchema: {
      id: z.number().int().positive().optional(),
      slug: z.string().min(1).optional(),
    },
    annotations: { destructiveHint: true },
  }, async (args) => {
    try {
      if (!args.id && !args.slug) return fail('Provide either id or slug.')
      const existing = await findPost({ id: args.id, slug: args.slug }, 'all')
      if (!existing) return fail('Post not found.')
      await payload.delete({ collection: 'posts', id: Number(existing.id) })
      return ok({ deleted: true, id: existing.id, slug: existing.slug })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('site_settings_get', {
    title: 'Get site settings',
    description: 'Read the site settings global (brand, titles, homepage copy, navigation, products, content sections, member registration and footer).',
    inputSchema: {},
    annotations: { readOnlyHint: true },
  }, async () => {
    try {
      const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
      return ok(settings)
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('site_settings_update', {
    title: 'Update site settings',
    description: 'Update one or more top-level fields of the site settings global. Call site_settings_get first to see current fields and value shapes. Provided keys replace their previous values (arrays are replaced as a whole); omitted keys stay unchanged.',
    inputSchema: {
      patch: z.record(z.string(), z.unknown()).describe('Object with site setting field names as keys, e.g. {"organization":"Deltropy","title":"Deltropy","showSubscribe":false,"links":[...]}'),
    },
  }, async (args) => {
    try {
      const patch = args.patch
      if (!patch || typeof patch !== 'object' || Array.isArray(patch) || !Object.keys(patch).length) {
        return fail('patch must be a non-empty object of site setting fields.')
      }
      const allowed = allowedKeys(payload, 'site-settings')
      const unknown = unknownKeys(patch, allowed)
      if (unknown.length) return fail(`Unknown site setting fields: ${unknown.join(', ')}. Use site_settings_get to inspect available fields.`)
      if (patch.links !== undefined && !Array.isArray(patch.links)) return fail('links must be an array of menu items.')
      if (patch.sections !== undefined && !Array.isArray(patch.sections)) return fail('sections must be an array of content sections.')
      const updated = await payload.updateGlobal({ slug: 'site-settings', data: patch as never, depth: 0 })
      return ok({ updated: Object.keys(patch), settings: updated })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  async function mailView() {
    const doc = await payload.findGlobal({ slug: 'mail-settings', depth: 0, showHiddenFields: true }) as unknown as Record<string, unknown>
    return {
      enabled: Boolean(doc.enabled), host: doc.host ?? null, port: doc.port ?? null, secure: Boolean(doc.secure),
      username: doc.username ?? null, sender: doc.sender ?? null, senderName: doc.senderName ?? null,
      notify: Boolean(doc.notify), hasCredential: Boolean(doc.credential),
    }
  }

  server.registerTool('mail_settings_get', {
    title: 'Get mail settings',
    description: 'Read SMTP and newsletter settings. The stored SMTP credential is never returned; hasCredential indicates whether one is saved.',
    inputSchema: {},
    annotations: { readOnlyHint: true },
  }, async () => {
    try {
      return ok(await mailView())
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('mail_settings_update', {
    title: 'Update mail settings',
    description: 'Update SMTP and newsletter settings. Only provided keys change. Send password to replace the stored SMTP credential (leave it out to keep the existing one).',
    inputSchema: {
      enabled: z.boolean().optional(),
      host: z.string().min(1).max(255).optional(),
      port: z.number().int().min(1).max(65535).optional(),
      secure: z.boolean().optional(),
      username: z.string().max(255).optional(),
      password: z.string().max(500).optional().describe('SMTP credential / authorization code (write-only)'),
      sender: z.string().email().optional(),
      senderName: z.string().max(120).optional(),
      notify: z.boolean().optional(),
    },
  }, async (args) => {
    try {
      const data: Record<string, unknown> = {}
      for (const key of MAIL_KEYS) {
        const value = args[key]
        if (value !== undefined) data[key] = value
      }
      if (!Object.keys(data).length) return fail('Provide at least one mail setting to update.')
      await payload.updateGlobal({ slug: 'mail-settings', data: data as never, depth: 0 })
      return ok({ updated: Object.keys(data).filter(key => key !== 'password'), mail: await mailView() })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  registerProductTools(server,payload)
  registerMomentsTools(server, payload)
  registerExtraMcpTools(server, payload)

  return server
}
