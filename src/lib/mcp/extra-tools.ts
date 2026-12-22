import { subscriberSelect } from '@/lib/subscription-preferences'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { z } from 'zod'
import type { Payload, Where } from 'payload'
import { demo } from '@/lib/preset'
import { presetPath } from '@/config/preset-pages'
import { announcementHref } from '@/lib/announcements'
import { validWebhookUrl } from '@/lib/webhooks'
import { BULK_COLLECTIONS, bulkUpdateDataSchema, executeBulkOperation } from '@/lib/bulk'
import { normalizeRedirectFrom, validRedirectTarget } from '@/collections/Redirects'

const LOCALES = ['en', 'zh-CN', 'zh-TW', 'ja', 'de', 'fr', 'es'] as const
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
const WEBHOOK_CHANNELS = ['slack', 'discord', 'feishu', 'telegram', 'custom'] as const
const WEBHOOK_EVENTS = ['post.published', 'announcement.published'] as const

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

function parseDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? null : date.toISOString()
}

export function registerExtraMcpTools(server: McpServer, payload: Payload) {
  // 1. Site Overview Stats
  server.registerTool('site_stats', {
    title: 'Get site statistics',
    description: 'Return live document counts across posts (published and drafts), pages, media, announcements, members, subscribers, users (total and pending approval), and active webhooks.',
    inputSchema: {},
    annotations: { readOnlyHint: true },
  }, async () => {
    try {
      const [
        postsPublished, postsDraft, pages, media, announcements,
        members, subscribers, users, usersPending, webhooksActive,
      ] = await Promise.all([
        payload.count({ collection: 'posts', where: { _status: { equals: 'published' } }, overrideAccess: true }),
        payload.count({ collection: 'posts', where: { _status: { equals: 'draft' } }, overrideAccess: true }),
        payload.count({ collection: 'pages', overrideAccess: true }),
        payload.count({ collection: 'media', overrideAccess: true }),
        payload.count({ collection: 'announcements', overrideAccess: true }),
        payload.count({ collection: 'members', overrideAccess: true }),
        payload.count({ collection: 'subscribers', overrideAccess: true }),
        payload.count({ collection: 'users', overrideAccess: true }),
        payload.count({ collection: 'users', where: { approvalStatus: { equals: 'pending' } }, overrideAccess: true }),
        payload.count({ collection: 'webhooks', where: { active: { equals: true } }, overrideAccess: true }),
      ])
      return ok({
        posts: { published: postsPublished.totalDocs, draft: postsDraft.totalDocs },
        pages: pages.totalDocs,
        media: media.totalDocs,
        announcements: announcements.totalDocs,
        members: members.totalDocs,
        subscribers: subscribers.totalDocs,
        users: { total: users.totalDocs, pendingApproval: usersPending.totalDocs },
        webhooks: { active: webhooksActive.totalDocs },
      })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  // 2. Pages
  server.registerTool('pages_list', {
    title: 'List pages',
    description: 'List CMS pages (published and drafts) with id, slug, title, description, status, and timestamps.',
    inputSchema: {
      status: z.enum(['all', 'draft', 'published']).default('all'),
      locale: z.enum([...LOCALES, 'all']).default('all'),
      search: z.string().min(1).optional(),
      limit: z.number().int().min(1).max(50).default(20),
      page: z.number().int().min(1).default(1),
    },
    annotations: { readOnlyHint: true },
  }, async (args) => {
    try {
      const where: Where = {}
      if (args.status !== 'all') where._status = { equals: args.status }
      if (args.search?.trim()) {
        const q = args.search.trim()
        where.or = [{ title: { like: q } }, { slug: { like: q } }, { description: { like: q } }]
      }
      const res = await payload.find({
        collection: 'pages', locale: args.locale as never, draft: true, depth: 0,
        where, limit: args.limit, page: args.page, sort: '-updatedAt',
        select: { title: true, slug: true, description: true, _status: true, updatedAt: true, createdAt: true },
      })
      return ok({ totalDocs: res.totalDocs, page: res.page, totalPages: res.totalPages, docs: res.docs })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('pages_get', {
    title: 'Get page',
    description: 'Read a single CMS page including its layout blocks by id or slug.',
    inputSchema: {
      id: z.number().int().positive().optional(),
      slug: z.string().min(1).optional(),
      locale: z.enum([...LOCALES, 'all']).default('all'),
    },
    annotations: { readOnlyHint: true },
  }, async (args) => {
    try {
      if (!args.id && !args.slug) return fail('Provide either id or slug.')
      const doc = args.id
        ? await payload.findByID({ collection: 'pages', id: args.id, draft: true, locale: args.locale as never, depth: 0 })
        : (await payload.find({ collection: 'pages', where: { slug: { equals: args.slug } }, limit: 1, draft: true, locale: args.locale as never, depth: 0 })).docs[0]
      if (!doc) return fail('Page not found.')
      return ok(doc)
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('pages_create', {
    title: 'Create page',
    description: 'Create a custom CMS page reachable at /p/<slug>.',
    inputSchema: {
      title: z.string().min(1).max(300),
      slug: z.string().regex(SLUG),
      locale: z.enum(LOCALES).default('en'),
      description: z.string().max(2000).optional(),
      status: z.enum(['draft', 'published']).default('draft'),
    },
  }, async (args) => {
    try {
      const { totalDocs } = await payload.count({ collection: 'pages', where: { slug: { equals: args.slug } }, overrideAccess: true })
      if (totalDocs) return fail(`Slug "${args.slug}" is already used by another page.`)
      const created = await payload.create({
        collection: 'pages',
        locale: args.locale as never,
        draft: args.status === 'draft',
        data: {
          title: args.title,
          slug: args.slug,
          ...(args.description !== undefined ? { description: args.description } : {}),
          _status: args.status,
        } as never,
      })
      return ok({ created: true, id: created.id, slug: created.slug, status: args.status })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('pages_update', {
    title: 'Update page',
    description: 'Update title, description, or publish status of a page by id or slug.',
    inputSchema: {
      id: z.number().int().positive().optional(),
      slug: z.string().min(1).optional(),
      locale: z.enum(LOCALES).default('en'),
      title: z.string().min(1).max(300).optional(),
      description: z.string().max(2000).nullable().optional(),
      status: z.enum(['draft', 'published']).optional(),
    },
  }, async (args) => {
    try {
      if (!args.id && !args.slug) return fail('Provide either id or slug.')
      const existing = args.id
        ? await payload.findByID({ collection: 'pages', id: args.id, draft: true, depth: 0 })
        : (await payload.find({ collection: 'pages', where: { slug: { equals: args.slug } }, limit: 1, draft: true, depth: 0 })).docs[0]
      if (!existing) return fail('Page not found.')
      const targetStatus = args.status || (existing._status === 'published' ? 'published' : 'draft')
      const data: Record<string, unknown> = { _status: targetStatus }
      if (args.title !== undefined) data.title = args.title
      if (args.description !== undefined) data.description = args.description
      const updated = await payload.update({
        collection: 'pages', id: existing.id, locale: args.locale as never,
        draft: targetStatus !== 'published', data: data as never,
      })
      return ok({ updated: true, id: updated.id, slug: updated.slug, status: targetStatus })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('pages_delete', {
    title: 'Delete page',
    description: 'Permanently delete a custom page by id or slug. Protected preset pages cannot be deleted.',
    inputSchema: {
      id: z.number().int().positive().optional(),
      slug: z.string().min(1).optional(),
    },
    annotations: { destructiveHint: true },
  }, async (args) => {
    try {
      if (!args.id && !args.slug) return fail('Provide either id or slug.')
      const existing = args.id
        ? await payload.findByID({ collection: 'pages', id: args.id, draft: true, depth: 0 })
        : (await payload.find({ collection: 'pages', where: { slug: { equals: args.slug } }, limit: 1, draft: true, depth: 0 })).docs[0]
      if (!existing) return fail('Page not found.')
      if (demo && typeof existing.slug === 'string' && presetPath(existing.slug)) {
        return fail('Preset pages cannot be deleted; unpublish instead.')
      }
      await payload.delete({ collection: 'pages', id: existing.id })
      return ok({ deleted: true, id: existing.id, slug: existing.slug })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  // 3. Announcements
  server.registerTool('announcements_list', {
    title: 'List announcements',
    description: 'List homepage announcement banners with localized titles, links, active flag, and schedule.',
    inputSchema: {
      active: z.boolean().optional(),
      locale: z.enum([...LOCALES, 'all']).default('all'),
      limit: z.number().int().min(1).max(50).default(20),
    },
    annotations: { readOnlyHint: true },
  }, async (args) => {
    try {
      const where: Where = {}
      if (args.active !== undefined) where.active = { equals: args.active }
      const res = await payload.find({
        collection: 'announcements', locale: args.locale as never, depth: 0,
        where, limit: args.limit, sort: ['-publishedAt', '-createdAt'],
      })
      return ok({ totalDocs: res.totalDocs, docs: res.docs })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('announcements_create', {
    title: 'Create announcement',
    description: 'Create a homepage announcement banner. Leave publishedAt empty to show immediately when active.',
    inputSchema: {
      title: z.string().min(1).max(300),
      locale: z.enum(LOCALES).default('en'),
      href: z.string().max(500).optional(),
      active: z.boolean().default(true),
      publishedAt: z.string().optional().describe('ISO 8601 date/time for scheduled display'),
    },
  }, async (args) => {
    try {
      if (args.href && !announcementHref(args.href)) return fail('href must be a site-relative path or HTTP/HTTPS URL.')
      const data: Record<string, unknown> = { title: args.title, active: args.active }
      if (args.href) data.href = args.href
      if (args.publishedAt) {
        const parsed = parseDate(args.publishedAt)
        if (!parsed) return fail('publishedAt must be a valid ISO 8601 date.')
        data.publishedAt = parsed
      }
      const created = await payload.create({ collection: 'announcements', locale: args.locale as never, data: data as never })
      return ok({ created: true, doc: created })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('announcements_update', {
    title: 'Update announcement',
    description: 'Update an announcement banner by id (title, translation, href, active, or schedule).',
    inputSchema: {
      id: z.number().int().positive(),
      locale: z.enum(LOCALES).default('en'),
      title: z.string().min(1).max(300).optional(),
      href: z.string().max(500).nullable().optional(),
      active: z.boolean().optional(),
      publishedAt: z.string().nullable().optional(),
    },
  }, async (args) => {
    try {
      if (args.href && !announcementHref(args.href)) return fail('href must be a site-relative path or HTTP/HTTPS URL.')
      const data: Record<string, unknown> = {}
      if (args.title !== undefined) data.title = args.title
      if (args.href !== undefined) data.href = args.href
      if (args.active !== undefined) data.active = args.active
      if (args.publishedAt !== undefined) {
        if (args.publishedAt === null) data.publishedAt = null
        else {
          const parsed = parseDate(args.publishedAt)
          if (!parsed) return fail('publishedAt must be a valid ISO 8601 date.')
          data.publishedAt = parsed
        }
      }
      if (!Object.keys(data).length) return fail('Provide at least one field to update.')
      const updated = await payload.update({ collection: 'announcements', id: args.id, locale: args.locale as never, data: data as never })
      return ok({ updated: true, doc: updated })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('announcements_delete', {
    title: 'Delete announcement',
    description: 'Permanently delete a homepage announcement by id.',
    inputSchema: { id: z.number().int().positive() },
    annotations: { destructiveHint: true },
  }, async (args) => {
    try {
      await payload.delete({ collection: 'announcements', id: args.id })
      return ok({ deleted: true, id: args.id })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  // 4. Members & Users
  server.registerTool('members_list', {
    title: 'List members',
    description: 'List organization member profiles (name, role/position, bio, website, listed flag, priority).',
    inputSchema: {
      listed: z.boolean().optional(),
      limit: z.number().int().min(1).max(100).default(50),
    },
    annotations: { readOnlyHint: true },
  }, async (args) => {
    try {
      const where: Where = {}
      if (args.listed !== undefined) where.listed = { equals: args.listed }
      const res = await payload.find({ collection: 'members', depth: 0, where, limit: args.limit, sort: ['priority', 'name'] })
      return ok({ totalDocs: res.totalDocs, docs: res.docs })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('members_update', {
    title: 'Update member profile',
    description: 'Update a member profile by id (name, position, bio, website, listed, priority).',
    inputSchema: {
      id: z.number().int().positive(),
      name: z.string().min(1).max(120).optional(),
      position: z.string().max(160).nullable().optional(),
      bio: z.string().max(2000).nullable().optional(),
      website: z.string().max(500).nullable().optional(),
      listed: z.boolean().optional(),
      priority: z.number().int().optional(),
    },
  }, async (args) => {
    try {
      const data: Record<string, unknown> = {}
      for (const key of ['name', 'position', 'bio', 'website', 'listed', 'priority'] as const) {
        if (args[key] !== undefined) data[key] = args[key]
      }
      if (!Object.keys(data).length) return fail('Provide at least one field to update.')
      const updated = await payload.update({ collection: 'members', id: args.id, data: data as never })
      return ok({ updated: true, doc: updated })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('users_list', {
    title: 'List user accounts',
    description: 'List user accounts with id, email, name, role, and approvalStatus. Filter by approvalStatus "pending" to review sign-up requests.',
    inputSchema: {
      role: z.enum(['admin', 'editor', 'member']).optional(),
      approvalStatus: z.enum(['pending', 'approved', 'rejected']).optional(),
      limit: z.number().int().min(1).max(100).default(50),
    },
    annotations: { readOnlyHint: true },
  }, async (args) => {
    try {
      const where: Where = {}
      if (args.role) where.role = { equals: args.role }
      if (args.approvalStatus) where.approvalStatus = { equals: args.approvalStatus }
      const res = await payload.find({
        collection: 'users', depth: 0, where, limit: args.limit, sort: '-createdAt',
        select: { email: true, name: true, role: true, approvalStatus: true, createdAt: true, updatedAt: true },
      })
      return ok({ totalDocs: res.totalDocs, docs: res.docs })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('users_approve', {
    title: 'Approve or reject user registration',
    description: 'Set a user account approvalStatus to "approved", "rejected", or "pending". Approving a member account automatically creates their public member profile.',
    inputSchema: {
      id: z.number().int().positive(),
      approvalStatus: z.enum(['approved', 'rejected', 'pending']),
    },
  }, async (args) => {
    try {
      const updated = await payload.update({
        collection: 'users', id: args.id, data: { approvalStatus: args.approvalStatus } as never,
      })
      return ok({
        updated: true, id: updated.id, email: updated.email,
        role: updated.role, approvalStatus: updated.approvalStatus,
      })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  // 5. Subscribers
  server.registerTool('subscribers_list', {
    title: 'List subscribers',
    description: 'List mailing list subscribers with email, locale, active flag, and timestamp.',
    inputSchema: {
      active: z.boolean().optional(),
      search: z.string().min(1).optional(),
      limit: z.number().int().min(1).max(100).default(50),
      page: z.number().int().min(1).default(1),
    },
    annotations: { readOnlyHint: true },
  }, async (args) => {
    try {
      const where: Where = {}
      if (args.active !== undefined) where.active = { equals: args.active }
      if (args.search?.trim()) where.email = { like: args.search.trim() }
      const res = await payload.find({
        collection: 'subscribers', depth: 0, where, limit: args.limit, page: args.page, sort: '-createdAt',
        select: subscriberSelect,
      })
      return ok({ totalDocs: res.totalDocs, page: res.page, totalPages: res.totalPages, docs: res.docs })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('subscribers_delete', {
    title: 'Delete subscriber',
    description: 'Remove a subscriber from the mailing list by id or email.',
    inputSchema: {
      id: z.number().int().positive().optional(),
      email: z.string().email().optional(),
    },
    annotations: { destructiveHint: true },
  }, async (args) => {
    try {
      if (!args.id && !args.email) return fail('Provide either id or email.')
      let targetId = args.id
      if (!targetId && args.email) {
        const res = await payload.find({ collection: 'subscribers', where: { email: { equals: args.email } }, limit: 1, depth: 0 })
        targetId = res.docs[0]?.id
      }
      if (!targetId) return fail('Subscriber not found.')
      await payload.delete({ collection: 'subscribers', id: targetId })
      return ok({ deleted: true, id: targetId })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  // 6. Media
  server.registerTool('media_list', {
    title: 'List media assets',
    description: 'List uploaded media library assets (id, filename, alt, mimeType, filesize, url, vaultPath).',
    inputSchema: {
      search: z.string().min(1).optional(),
      mimePrefix: z.string().min(1).optional().describe('Filter by MIME prefix, e.g. "image/" or "application/pdf"'),
      limit: z.number().int().min(1).max(100).default(30),
      page: z.number().int().min(1).default(1),
    },
    annotations: { readOnlyHint: true },
  }, async (args) => {
    try {
      const where: Where = {}
      if (args.search?.trim()) {
        const q = args.search.trim()
        where.or = [{ filename: { like: q } }, { alt: { like: q } }]
      }
      if (args.mimePrefix?.trim()) where.mimeType = { like: args.mimePrefix.trim() }
      const res = await payload.find({
        collection: 'media', depth: 0, where, limit: args.limit, page: args.page, sort: '-createdAt',
        select: { filename: true, alt: true, mimeType: true, filesize: true, url: true, vaultPath: true, createdAt: true },
      })
      return ok({ totalDocs: res.totalDocs, page: res.page, totalPages: res.totalPages, docs: res.docs })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('media_delete', {
    title: 'Delete media asset',
    description: 'Permanently delete a media asset by id.',
    inputSchema: { id: z.number().int().positive() },
    annotations: { destructiveHint: true },
  }, async (args) => {
    try {
      await payload.delete({ collection: 'media', id: args.id })
      return ok({ deleted: true, id: args.id })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  // 7. Webhooks
  server.registerTool('webhooks_list', {
    title: 'List webhooks',
    description: 'List configured notification webhooks (name, channel, url, active, events).',
    inputSchema: {
      active: z.boolean().optional(),
      limit: z.number().int().min(1).max(50).default(30),
    },
    annotations: { readOnlyHint: true },
  }, async (args) => {
    try {
      const where: Where = {}
      if (args.active !== undefined) where.active = { equals: args.active }
      const res = await payload.find({ collection: 'webhooks', depth: 0, where, limit: args.limit, sort: '-updatedAt' })
      return ok({ totalDocs: res.totalDocs, docs: res.docs })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('webhooks_create', {
    title: 'Create webhook',
    description: 'Create a notification webhook for post or announcement publishing events.',
    inputSchema: {
      name: z.string().min(1).max(120),
      channel: z.enum(WEBHOOK_CHANNELS).default('custom'),
      url: z.string().url(),
      active: z.boolean().default(true),
      events: z.array(z.enum(WEBHOOK_EVENTS)).min(1).default(['post.published']),
    },
  }, async (args) => {
    try {
      if (!validWebhookUrl(args.url)) return fail('Webhook URL must be HTTPS (or http://localhost for local debugging).')
      const created = await payload.create({
        collection: 'webhooks',
        data: { name: args.name, channel: args.channel, url: args.url, active: args.active, events: args.events } as never,
      })
      return ok({ created: true, doc: created })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('webhooks_update', {
    title: 'Update webhook',
    description: 'Update a webhook configuration by id.',
    inputSchema: {
      id: z.number().int().positive(),
      name: z.string().min(1).max(120).optional(),
      channel: z.enum(WEBHOOK_CHANNELS).optional(),
      url: z.string().url().optional(),
      active: z.boolean().optional(),
      events: z.array(z.enum(WEBHOOK_EVENTS)).min(1).optional(),
    },
  }, async (args) => {
    try {
      if (args.url && !validWebhookUrl(args.url)) return fail('Webhook URL must be HTTPS (or http://localhost for local debugging).')
      const data: Record<string, unknown> = {}
      for (const key of ['name', 'channel', 'url', 'active', 'events'] as const) {
        if (args[key] !== undefined) data[key] = args[key]
      }
      if (!Object.keys(data).length) return fail('Provide at least one field to update.')
      const updated = await payload.update({ collection: 'webhooks', id: args.id, data: data as never })
      return ok({ updated: true, doc: updated })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('webhooks_delete', {
    title: 'Delete webhook',
    description: 'Permanently delete a webhook by id.',
    inputSchema: { id: z.number().int().positive() },
    annotations: { destructiveHint: true },
  }, async (args) => {
    try {
      await payload.delete({ collection: 'webhooks', id: args.id })
      return ok({ deleted: true, id: args.id })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  // 8. Bulk Operations (Posts & All Collections)
  server.registerTool('posts_bulk_update', {
    title: 'Bulk update posts',
    description: 'Batch update multiple posts at once by IDs or slugs: replace/add/remove authors (member IDs), set fallback author, category, replace/add/remove tags, featured flag, coverStyle, or publish/unpublish status.',
    inputSchema: {
      ids: z.array(z.number().int().positive()).max(100).optional(),
      slugs: z.array(z.string().min(1)).max(100).optional(),
      authors: z.array(z.number().int().positive()).max(20).optional().describe('Replace authors with these member IDs'),
      addAuthors: z.array(z.number().int().positive()).max(20).optional().describe('Append these member IDs to existing authors'),
      removeAuthors: z.array(z.number().int().positive()).max(20).optional().describe('Remove these member IDs from existing authors'),
      author: z.string().max(120).nullable().optional().describe('Fallback byline'),
      category: z.enum(['product', 'organization', 'science', 'research', 'publication']).optional(),
      tags: z.array(z.string().min(1).max(60)).max(30).optional(),
      addTags: z.array(z.string().min(1).max(60)).max(30).optional(),
      removeTags: z.array(z.string().min(1).max(60)).max(30).optional(),
      featured: z.boolean().optional(),
      coverStyle: z.enum(['auto', 'mist', 'sunrise', 'ocean', 'dusk']).nullable().optional(),
      status: z.enum(['draft', 'published']).optional(),
    },
  }, async (args) => {
    try {
      const targetIds = new Set<number>(args.ids ?? [])
      if (args.slugs?.length) {
        const found = await payload.find({
          collection: 'posts',
          where: { slug: { in: args.slugs } },
          limit: args.slugs.length,
          depth: 0,
          draft: true,
        })
        for (const doc of found.docs) targetIds.add(doc.id)
      }
      if (!targetIds.size) return fail('No matching posts found for the provided ids/slugs.')
      const { ids: _ids, slugs: _slugs, ...data } = args
      const res = await executeBulkOperation(
        payload,
        { role: 'admin' },
        { collection: 'posts', action: 'update', ids: Array.from(targetIds), data },
        { bypassAuthCheck: true },
      )
      return ok(res)
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('posts_bulk_delete', {
    title: 'Bulk delete posts',
    description: 'Permanently delete multiple posts at once by IDs or slugs. Cannot be undone.',
    inputSchema: {
      ids: z.array(z.number().int().positive()).max(100).optional(),
      slugs: z.array(z.string().min(1)).max(100).optional(),
    },
    annotations: { destructiveHint: true },
  }, async (args) => {
    try {
      const targetIds = new Set<number>(args.ids ?? [])
      if (args.slugs?.length) {
        const found = await payload.find({
          collection: 'posts',
          where: { slug: { in: args.slugs } },
          limit: args.slugs.length,
          depth: 0,
          draft: true,
        })
        for (const doc of found.docs) targetIds.add(doc.id)
      }
      if (!targetIds.size) return fail('No matching posts found for the provided ids/slugs.')
      const res = await executeBulkOperation(
        payload,
        { role: 'admin' },
        { collection: 'posts', action: 'delete', ids: Array.from(targetIds) },
        { bypassAuthCheck: true },
      )
      return ok(res)
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('collection_bulk_action', {
    title: 'Bulk update or delete collection items',
    description: 'Run batch update or delete across pages, announcements, members, subscribers, users, webhooks, media, or posts. Supports bulk approving users, publishing pages, toggling announcements/subscribers/webhooks/members, and bulk deletion (preset pages and users are protected).',
    inputSchema: {
      collection: z.enum(BULK_COLLECTIONS),
      action: z.enum(['update', 'delete']),
      ids: z.array(z.number().int().positive()).min(1).max(100),
      data: bulkUpdateDataSchema.optional(),
    },
  }, async (args) => {
    try {
      const res = await executeBulkOperation(
        payload,
        { role: 'admin' },
        { collection: args.collection, action: args.action, ids: args.ids, data: args.data },
        { bypassAuthCheck: true },
      )
      return ok(res)
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  // 9. Redirects
  server.registerTool('redirects_list', {
    title: 'List redirect rules',
    description: 'List configured URL redirect rules (from, to, code, active, note).',
    inputSchema: {
      active: z.boolean().optional(),
      limit: z.number().int().min(1).max(100).default(50),
    },
    annotations: { readOnlyHint: true },
  }, async (args) => {
    try {
      const where: Where = {}
      if (args.active !== undefined) where.active = { equals: args.active }
      const res = await payload.find({ collection: 'redirects', depth: 0, where, limit: args.limit, sort: '-updatedAt' })
      return ok({ totalDocs: res.totalDocs, docs: res.docs })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('redirects_create', {
    title: 'Create redirect rule',
    description: 'Create a 301/302/307/308 URL redirect from a site path to a target path or URL.',
    inputSchema: {
      from: z.string().min(2).max(300),
      to: z.string().min(1).max(500),
      code: z.enum(['308', '301', '307', '302']).default('308'),
      active: z.boolean().default(true),
      note: z.string().max(200).optional(),
    },
  }, async (args) => {
    try {
      const from = normalizeRedirectFrom(args.from)
      if (!from || from === '/' || from.startsWith('/admin') || from.startsWith('/console') || from.startsWith('/api')) {
        return fail('Invalid source path.')
      }
      if (!validRedirectTarget(args.to)) return fail('Target must be a site path or HTTP/HTTPS URL.')
      const created = await payload.create({
        collection: 'redirects',
        data: { from, to: args.to.trim(), code: args.code, active: args.active, ...(args.note ? { note: args.note } : {}) } as never,
      })
      return ok({ created: true, doc: created })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('redirects_delete', {
    title: 'Delete redirect rule',
    description: 'Permanently delete a redirect rule by id.',
    inputSchema: { id: z.number().int().positive() },
    annotations: { destructiveHint: true },
  }, async (args) => {
    try {
      await payload.delete({ collection: 'redirects', id: args.id })
      return ok({ deleted: true, id: args.id })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  // 10. Studies (Experiment Reports)
  server.registerTool('studies_list', {
    title: 'List studies',
    description: 'List CMS experiment studies with code, slug, order, title, status, and timestamps.',
    inputSchema: {
      status: z.enum(['all', 'draft', 'published']).default('all'),
      locale: z.enum([...LOCALES, 'all']).default('all'),
      limit: z.number().int().min(1).max(50).default(20),
    },
    annotations: { readOnlyHint: true },
  }, async (args) => {
    try {
      const where: Where = {}
      if (args.status !== 'all') where._status = { equals: args.status }
      const res = await payload.find({
        collection: 'studies', locale: args.locale as never, draft: true, depth: 0,
        where, limit: args.limit, sort: 'order',
      })
      return ok({ totalDocs: res.totalDocs, docs: res.docs })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('studies_get', {
    title: 'Get study',
    description: 'Read a single experiment study by id or slug.',
    inputSchema: {
      id: z.number().int().positive().optional(),
      slug: z.string().min(1).optional(),
      locale: z.enum([...LOCALES, 'all']).default('all'),
    },
    annotations: { readOnlyHint: true },
  }, async (args) => {
    try {
      if (!args.id && !args.slug) return fail('Provide either id or slug.')
      const doc = args.id
        ? await payload.findByID({ collection: 'studies', id: args.id, draft: true, locale: args.locale as never, depth: 1 })
        : (await payload.find({ collection: 'studies', where: { slug: { equals: args.slug } }, limit: 1, draft: true, locale: args.locale as never, depth: 1 })).docs[0]
      if (!doc) return fail('Study not found.')
      return ok(doc)
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('studies_create', {
    title: 'Create study',
    description: 'Create an experiment study rendered at /experiments/<slug> with animated metric bars and full report body.',
    inputSchema: {
      code: z.string().min(1).max(40),
      slug: z.string().regex(SLUG),
      title: z.string().min(1).max(300),
      locale: z.enum(LOCALES).default('en'),
      order: z.number().int().default(11),
      author: z.string().max(120).optional(),
      reportUrl: z.string().url().optional(),
      method: z.string().optional(),
      finding: z.string().optional(),
      limit: z.string().optional(),
      metricsUnit: z.string().optional(),
      metrics: z.array(z.object({
        label: z.string().min(1),
        value: z.number(),
        max: z.number().positive(),
        suffix: z.string().default(''),
      })).optional(),
      paperHtml: z.string().optional(),
      status: z.enum(['draft', 'published']).default('draft'),
    },
  }, async (args) => {
    try {
      const { locale, status, ...rest } = args
      const created = await payload.create({
        collection: 'studies',
        locale: locale as never,
        draft: status === 'draft',
        data: { ...rest, _status: status } as never,
      })
      return ok({ created: true, id: created.id, slug: created.slug, status })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('studies_update', {
    title: 'Update study',
    description: 'Update an experiment study by id or slug.',
    inputSchema: {
      id: z.number().int().positive().optional(),
      slug: z.string().min(1).optional(),
      locale: z.enum(LOCALES).default('en'),
      title: z.string().min(1).max(300).optional(),
      method: z.string().optional(),
      finding: z.string().optional(),
      limit: z.string().optional(),
      paperHtml: z.string().optional(),
      status: z.enum(['draft', 'published']).optional(),
    },
  }, async (args) => {
    try {
      if (!args.id && !args.slug) return fail('Provide either id or slug.')
      const existing = args.id
        ? await payload.findByID({ collection: 'studies', id: args.id, draft: true, depth: 0 })
        : (await payload.find({ collection: 'studies', where: { slug: { equals: args.slug } }, limit: 1, draft: true, depth: 0 })).docs[0]
      if (!existing) return fail('Study not found.')
      const targetStatus = args.status || (existing._status === 'published' ? 'published' : 'draft')
      const data: Record<string, unknown> = { _status: targetStatus }
      for (const k of ['title', 'method', 'finding', 'limit', 'paperHtml'] as const) {
        if (args[k] !== undefined) data[k] = args[k]
      }
      const updated = await payload.update({
        collection: 'studies', id: existing.id, locale: args.locale as never,
        draft: targetStatus !== 'published', data: data as never,
      })
      return ok({ updated: true, id: updated.id, status: targetStatus })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('studies_delete', {
    title: 'Delete study',
    description: 'Permanently delete a CMS study by id or slug.',
    inputSchema: {
      id: z.number().int().positive().optional(),
      slug: z.string().min(1).optional(),
    },
    annotations: { destructiveHint: true },
  }, async (args) => {
    try {
      if (!args.id && !args.slug) return fail('Provide either id or slug.')
      const existing = args.id
        ? await payload.findByID({ collection: 'studies', id: args.id, draft: true, depth: 0 })
        : (await payload.find({ collection: 'studies', where: { slug: { equals: args.slug } }, limit: 1, draft: true, depth: 0 })).docs[0]
      if (!existing) return fail('Study not found.')
      await payload.delete({ collection: 'studies', id: existing.id })
      return ok({ deleted: true, id: existing.id })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  // 11. Links (Friends / Partners)
  server.registerTool('links_list', {
    title: 'List friend/partner links',
    description: 'List configured friend or partner links (name, url, description, group, order, active).',
    inputSchema: {
      active: z.boolean().optional(),
      limit: z.number().int().min(1).max(100).default(50),
    },
    annotations: { readOnlyHint: true },
  }, async (args) => {
    try {
      const where: Where = {}
      if (args.active !== undefined) where.active = { equals: args.active }
      const res = await payload.find({ collection: 'links' as never, locale: 'all', depth: 0, where, limit: args.limit, sort: ['order', 'name'] })
      return ok({ totalDocs: res.totalDocs, docs: res.docs })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('links_create', {
    title: 'Create friend/partner link',
    description: 'Add a friend or partner link entry.',
    inputSchema: {
      name: z.string().min(1).max(120),
      url: z.string().url(),
      description: z.string().max(500).optional(),
      locale: z.enum(LOCALES).default('en'),
      group: z.string().max(60).default('Friends'),
      order: z.number().int().default(0),
      active: z.boolean().default(true),
    },
  }, async (args) => {
    try {
      const { locale, ...rest } = args
      const created = await payload.create({
        collection: 'links' as never,
        locale: locale as never,
        data: rest as never,
      })
      return ok({ created: true, doc: created })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })

  server.registerTool('links_delete', {
    title: 'Delete friend/partner link',
    description: 'Permanently delete a link by id.',
    inputSchema: { id: z.number().int().positive() },
    annotations: { destructiveHint: true },
  }, async (args) => {
    try {
      await payload.delete({ collection: 'links' as never, id: args.id })
      return ok({ deleted: true, id: args.id })
    } catch (error) {
      return fail(errorMessage(error))
    }
  })
}
