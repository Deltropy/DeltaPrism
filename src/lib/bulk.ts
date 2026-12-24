import { mediaFolder } from './media/folder'
import { mediaDeleteContext } from './media/references'
import { z } from 'zod'
import type { Payload } from 'payload'
import { isAdminUser, isStaffUser } from './access'
import { demo } from './preset'
import { presetPath } from '@/config/preset-pages'

export const BULK_COLLECTIONS = [
  'posts',
  'pages',
  'studies',
  'moments',
  'announcements',
  'members',
  'subscribers',
  'users',
  'webhooks',
  'redirects',
  'links',
  'media',
] as const

export type BulkCollection = (typeof BULK_COLLECTIONS)[number]

const ADMIN_ONLY_COLLECTIONS = new Set<BulkCollection>(['members', 'users', 'webhooks', 'redirects'])
const CATEGORIES = ['product', 'organization', 'science', 'research', 'publication'] as const
const COVER_STYLES = ['auto', 'mist', 'sunrise', 'ocean', 'dusk'] as const

const idSchema = z.union([z.number().int().positive(), z.string().regex(/^\d+$/).transform(Number)])

export const bulkUpdateDataSchema = z.object({
  directory: mediaFolder.optional(),
  // Posts
  authors: z.array(idSchema).max(20).optional(),
  addAuthors: z.array(idSchema).max(20).optional(),
  removeAuthors: z.array(idSchema).max(20).optional(),
  author: z.string().max(120).nullable().optional(),
  category: z.enum(CATEGORIES).optional(),
  tags: z.array(z.string().min(1).max(60)).max(30).optional(),
  addTags: z.array(z.string().min(1).max(60)).max(30).optional(),
  removeTags: z.array(z.string().min(1).max(60)).max(30).optional(),
  featured: z.boolean().optional(),
  coverStyle: z.enum(COVER_STYLES).nullable().optional(),
  // Posts & Pages
  status: z.enum(['draft', 'published']).optional(),
  // Announcements, Subscribers, Webhooks
  active: z.boolean().optional(),
  pinned: z.boolean().optional(),
  published: z.boolean().optional(),
  // Members
  listed: z.boolean().optional(),
  position: z.string().max(160).nullable().optional(),
  // Users
  approvalStatus: z.enum(['pending', 'approved', 'rejected']).optional(),
  role: z.enum(['admin', 'editor', 'member']).optional(),
})

export const bulkRequestSchema = z.object({
  collection: z.enum(BULK_COLLECTIONS),
  action: z.enum(['update', 'delete']),
  ids: z.array(idSchema).min(1).max(100),
  data: bulkUpdateDataSchema.optional(),
})

export type BulkRequest = z.infer<typeof bulkRequestSchema>
export type BulkUpdateData = z.infer<typeof bulkUpdateDataSchema>

export type BulkResult = {
  collection: BulkCollection
  action: 'update' | 'delete'
  total: number
  succeeded: number
  skipped: number
  errors: { id: number; message: string }[]
}

function relationIds(value: unknown): number[] {
  if (!Array.isArray(value)) return []
  const ids: number[] = []
  for (const item of value) {
    if (typeof item === 'number') ids.push(item)
    else if (item && typeof item === 'object' && 'id' in item && typeof (item as { id?: unknown }).id === 'number') {
      ids.push((item as { id: number }).id)
    }
  }
  return ids
}

export function canRunBulk(user: { role?: string | null; id?: number | string } | null | undefined, collection: BulkCollection) {
  if (ADMIN_ONLY_COLLECTIONS.has(collection)) return isAdminUser(user)
  return isStaffUser(user)
}

export async function executeBulkOperation(
  payload: Payload,
  user: { role?: string | null; id?: number | string } | null | undefined,
  request: BulkRequest,
  options: { bypassAuthCheck?: boolean } = {},
): Promise<BulkResult> {
  if (!options.bypassAuthCheck && !canRunBulk(user, request.collection)) {
    throw new Error('Forbidden: insufficient permissions for this bulk operation.')
  }

  const uniqueIds = Array.from(new Set(request.ids))
  const result: BulkResult = {
    collection: request.collection,
    action: request.action,
    total: uniqueIds.length,
    succeeded: 0,
    skipped: 0,
    errors: [],
  }

  if (request.action === 'delete') {
    if (request.collection === 'users') {
      throw new Error('Bulk deleting users is not permitted.')
    }
    const context=request.collection==='media'?await mediaDeleteContext(payload,uniqueIds):undefined
    for (const id of uniqueIds) {
      try {
        if (request.collection === 'pages' && demo) {
          const doc = await payload.findByID({ collection: 'pages', id, depth: 0, draft: true, overrideAccess: true })
          if (typeof doc?.slug === 'string' && presetPath(doc.slug)) {
            result.skipped++
            continue
          }
        }
        await payload.delete({ collection: request.collection, id, overrideAccess: true, context })
        result.succeeded++
      } catch (err) {
        result.errors.push({ id, message: err instanceof Error ? err.message : 'Delete failed' })
      }
    }
    return result
  }

  const patch = request.data
  if (!patch || !Object.keys(patch).length) {
    throw new Error('Provide at least one field in data for bulk update.')
  }

  for (const id of uniqueIds) {
    try {
      if (request.collection === 'media' && patch.directory !== undefined) {
        await payload.update({collection:'media',id,data:{directory:patch.directory}})
        result.succeeded++
        continue
      }
      if (request.collection === 'posts') {
        const existing = await payload.findByID({ collection: 'posts', id, depth: 0, draft: true, overrideAccess: true })
        const data: Record<string, unknown> = {}

        if (patch.authors !== undefined) {
          data.authors = Array.from(new Set(patch.authors))
        } else if (patch.addAuthors?.length || patch.removeAuthors?.length) {
          const current = new Set(relationIds(existing.authors))
          for (const addId of patch.addAuthors ?? []) current.add(addId)
          for (const remId of patch.removeAuthors ?? []) current.delete(remId)
          data.authors = Array.from(current)
        }

        if (patch.author !== undefined) data.author = patch.author
        if (patch.category !== undefined) data.category = patch.category
        if (patch.featured !== undefined) data.featured = patch.featured
        if (patch.coverStyle !== undefined) data.coverStyle = patch.coverStyle

        if (patch.tags !== undefined) {
          data.tags = Array.from(new Set(patch.tags))
        } else if (patch.addTags?.length || patch.removeTags?.length) {
          const current = new Set(Array.isArray(existing.tags) ? existing.tags : [])
          for (const t of patch.addTags ?? []) current.add(t)
          for (const t of patch.removeTags ?? []) current.delete(t)
          data.tags = Array.from(current)
        }

        const currentStatus = existing._status === 'published' ? 'published' : 'draft'
        const targetStatus = patch.status ?? currentStatus
        if (patch.status !== undefined) {
          data._status = targetStatus
          if (targetStatus === 'published' && !existing.publishedAt) {
            data.publishedAt = new Date().toISOString()
          }
        }

        if (!Object.keys(data).length) {
          result.skipped++
          continue
        }

        await payload.update({
          collection: 'posts',
          id,
          // Explicit unpublish must update the live record. Normal edits preserve draft revisions.
          draft: patch.status === undefined && currentStatus === 'draft',
          data: data as never,
          overrideAccess: true,
        })
        result.succeeded++
        continue
      }

      if (request.collection === 'pages' || request.collection === 'studies') {
        if (patch.status === undefined) {
          result.skipped++
          continue
        }
        await payload.update({
          collection: request.collection,
          id,
          draft: false,
          data: { _status: patch.status } as never,
          overrideAccess: true,
        })
        result.succeeded++
        continue
      }

      if (request.collection === 'announcements' || request.collection === 'subscribers' || request.collection === 'webhooks' || request.collection === 'redirects' || request.collection === 'links') {
        if (patch.active === undefined) {
          result.skipped++
          continue
        }
        await payload.update({
          collection: request.collection,
          id,
          data: { active: patch.active } as never,
          overrideAccess: true,
        })
        result.succeeded++
        continue
      }

      if (request.collection === 'moments') {
        const { pinned, published } = patch
        if (pinned === undefined && published === undefined) {
          result.skipped++
          continue
        }
        await payload.update({ collection:'moments', id, data:{ pinned, published }, overrideAccess:true })
        result.succeeded++
        continue
      }

      if (request.collection === 'members') {
        const data: Record<string, unknown> = {}
        if (patch.listed !== undefined) data.listed = patch.listed
        if (patch.position !== undefined) data.position = patch.position
        if (!Object.keys(data).length) {
          result.skipped++
          continue
        }
        await payload.update({ collection: 'members', id, data: data as never, overrideAccess: true })
        result.succeeded++
        continue
      }

      if (request.collection === 'users') {
        const data: Record<string, unknown> = {}
        if (String(user?.id) === String(id)) { result.skipped++; continue }
        if (patch.approvalStatus !== undefined) data.approvalStatus = patch.approvalStatus
        if (patch.role !== undefined) data.role = patch.role
        if (!Object.keys(data).length) {
          result.skipped++
          continue
        }
        await payload.update({ collection: 'users', id, data: data as never, overrideAccess: true })
        result.succeeded++
        continue
      }

      result.skipped++
    } catch (err) {
      result.errors.push({ id, message: err instanceof Error ? err.message : 'Update failed' })
    }
  }

  return result
}
