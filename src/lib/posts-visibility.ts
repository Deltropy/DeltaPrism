import type { Where } from 'payload'

/**
 * Payload `where` clause for posts visible to public visitors:
 * published and either without a scheduled publishedAt or with publishedAt <= now.
 */
export function visiblePosts(now = new Date()): Where {
  return {
    and: [
      { _status: { equals: 'published' } },
      {
        or: [
          { publishedAt: { exists: false } },
          { publishedAt: { less_than_equal: now.toISOString() } },
        ],
      },
    ],
  }
}

export function isPostLive(
  doc: { _status?: string | null; publishedAt?: string | null },
  now = new Date(),
): boolean {
  if (doc._status !== 'published') return false
  if (!doc.publishedAt) return true
  const ts = Date.parse(doc.publishedAt)
  return Number.isNaN(ts) || ts <= now.getTime()
}
