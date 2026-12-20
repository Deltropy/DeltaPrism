import { describe, expect, it } from 'vitest'
import { isPostLive, visiblePosts } from '@/lib/posts-visibility'

describe('scheduled post publishing', () => {
  const now = new Date('2026-12-20T12:00:00.000Z')

  it('treats published posts without date or with past date as live', () => {
    expect(isPostLive({ _status: 'published', publishedAt: null }, now)).toBe(true)
    expect(isPostLive({ _status: 'published', publishedAt: '2026-12-19T10:00:00.000Z' }, now)).toBe(true)
    expect(isPostLive({ _status: 'published', publishedAt: '2026-12-20T12:00:00.000Z' }, now)).toBe(true)
  })

  it('hides drafts and future-scheduled posts until publishedAt arrives', () => {
    expect(isPostLive({ _status: 'draft', publishedAt: '2026-12-19T10:00:00.000Z' }, now)).toBe(false)
    expect(isPostLive({ _status: 'published', publishedAt: '2026-12-21T00:00:00.000Z' }, now)).toBe(false)
  })

  it('builds a Payload where clause checking _status and publishedAt <= now', () => {
    expect(visiblePosts(now)).toEqual({
      and: [
        { _status: { equals: 'published' } },
        {
          or: [
            { publishedAt: { exists: false } },
            { publishedAt: { less_than_equal: '2026-12-20T12:00:00.000Z' } },
          ],
        },
      ],
    })
  })
})
