import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { Payload, Where } from 'payload'
import { z } from 'zod'

function ok(data: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(data, null, 2) }] }
}

function fail(message: string) {
  return { isError: true, content: [{ type: 'text' as const, text: message }] }
}

export function registerMomentsTools(server: McpServer, payload: Payload) {
  server.registerTool('moments_list', {
    title: 'List moments',
    description: 'List short-form moments (updates, notes) with optional published/tag filters.',
    inputSchema: {
      published: z.boolean().optional(),
      tag: z.string().min(1).optional(),
      limit: z.number().int().min(1).max(100).default(30),
    },
    annotations: { readOnlyHint: true },
  }, async (args) => {
    try {
      const where: Where = {}
      if (args.published !== undefined) where.published = { equals: args.published }
      if (args.tag) where.tags = { contains: args.tag }
      const res = await payload.find({
        collection: 'moments',
        locale: 'all',
        depth: 0,
        where,
        limit: args.limit,
        sort: '-publishedAt',
      })
      return ok({ totalDocs: res.totalDocs, docs: res.docs })
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Failed to list moments')
    }
  })

  server.registerTool('moments_create', {
    title: 'Create a moment',
    description: 'Publish or draft a short-form moment at /moments with optional bilingual copy, tags, and pinned flag.',
    inputSchema: {
      content: z.string().min(1).max(4000),
      contentZh: z.string().max(4000).optional(),
      tags: z.array(z.string().min(1).max(60)).max(20).optional(),
      author: z.string().max(120).optional(),
      pinned: z.boolean().default(false),
      published: z.boolean().default(true),
      publishedAt: z.string().datetime({ offset: true }).optional(),
    },
  }, async (args) => {
    try {
      const created = await payload.create({
        collection: 'moments',
        locale: 'en',
        data: {
          content: args.content,
          tags: args.tags,
          author: args.author,
          pinned: args.pinned,
          published: args.published,
          publishedAt: args.publishedAt || new Date().toISOString(),
        },
      })
      if (args.contentZh) {
        await payload.update({
          collection: 'moments',
          id: created.id,
          locale: 'zh-CN',
          data: { content: args.contentZh },
        })
      }
      return ok({ created: true, id: created.id })
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Failed to create moment')
    }
  })

  server.registerTool('moments_update', {
    title: 'Update a moment',
    description: 'Update an existing moment by ID (content, translations, tags, pinned, published).',
    inputSchema: {
      id: z.number().int().positive(),
      content: z.string().min(1).max(4000).optional(),
      contentZh: z.string().max(4000).optional(),
      tags: z.array(z.string().min(1).max(60)).max(20).optional(),
      author: z.string().max(120).nullable().optional(),
      pinned: z.boolean().optional(),
      published: z.boolean().optional(),
      publishedAt: z.string().datetime({ offset: true }).optional(),
    },
  }, async (args) => {
    try {
      const enData: Record<string, unknown> = {}
      for (const key of ['content', 'tags', 'author', 'pinned', 'published', 'publishedAt'] as const) {
        if (args[key] !== undefined) enData[key] = args[key]
      }
      if (Object.keys(enData).length) {
        await payload.update({
          collection: 'moments',
          id: args.id,
          locale: 'en',
          data: enData,
        })
      }
      if (args.contentZh !== undefined) {
        await payload.update({
          collection: 'moments',
          id: args.id,
          locale: 'zh-CN',
          data: { content: args.contentZh },
        })
      }
      return ok({ updated: true, id: args.id })
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Failed to update moment')
    }
  })

  server.registerTool('moments_delete', {
    title: 'Delete a moment',
    description: 'Permanently delete a moment by ID.',
    inputSchema: {
      id: z.number().int().positive(),
    },
    annotations: { destructiveHint: true },
  }, async (args) => {
    try {
      await payload.delete({ collection: 'moments', id: args.id })
      return ok({ deleted: true, id: args.id })
    } catch (error) {
      return fail(error instanceof Error ? error.message : 'Failed to delete moment')
    }
  })
}
