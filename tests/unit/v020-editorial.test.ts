import { describe, expect, it } from 'vitest'
import {
  buildUnlockCookie,
  hashPostPassword,
  hasUnlockedPost,
  isPasswordHash,
  unlockLimiter,
  verifyPostPassword,
} from '@/lib/post-password'
import { findSeriesBySlug, groupSeries, seriesForPost, seriesSlug } from '@/lib/series'
import { renderMomentsRss, type PublicMoment } from '@/lib/moments'
import type { EditorialPost } from '@/lib/content/posts'

describe('post password protection', () => {
  it('hashes and verifies passwords using salted scrypt', () => {
    const hashA = hashPostPassword('secret-123')
    const hashB = hashPostPassword('secret-123')
    expect(isPasswordHash(hashA)).toBe(true)
    expect(hashA).not.toBe(hashB)
    expect(verifyPostPassword('secret-123', hashA)).toBe(true)
    expect(verifyPostPassword('wrong-pass', hashA)).toBe(false)
    expect(verifyPostPassword('secret-123', 'not-a-hash')).toBe(false)
  })

  it('issues signed unlock cookies that invalidate when password rotates', () => {
    process.env.PAYLOAD_SECRET = 'unit-test-secret-for-post-password'
    const hashV1 = hashPostPassword('alpha')
    const hashV2 = hashPostPassword('beta')
    const cookie = buildUnlockCookie(undefined, 'private-note', hashV1)
    expect(hasUnlockedPost(cookie, 'private-note', hashV1)).toBe(true)
    expect(hasUnlockedPost(cookie, 'other-note', hashV1)).toBe(false)
    // Changing password invalidates old unlock cookie automatically
    expect(hasUnlockedPost(cookie, 'private-note', hashV2)).toBe(false)
    // Tampering invalidates cookie
    expect(hasUnlockedPost(cookie + 'x', 'private-note', hashV1)).toBe(false)
  })

  it('rate limits repeated unlock attempts per key', () => {
    const key = '127.0.0.1:rate-limit-test'
    const now = Date.now()
    for (let i = 0; i < 10; i++) {
      expect(unlockLimiter.allow(key, now + i)).toBe(true)
    }
    expect(unlockLimiter.allow(key, now + 20)).toBe(false)
  })
})

describe('article series grouping', () => {
  const mkPost = (slug: string, series?: string, seriesOrder?: number, publishedAt = '2026-12-20'): EditorialPost => ({
    slug,
    category: 'research',
    publishedAt,
    readingMinutes: 5,
    author: 'Deltropy',
    tags: [],
    accentHue: 210,
    title: { en: slug, zh: slug },
    excerpt: { en: slug, zh: slug },
    sections: [],
    series,
    seriesOrder,
  })

  it('orders posts within a series by seriesOrder and resolves by slug', () => {
    const posts = [
      mkPost('part-2', 'Argus Deep Dive', 2, '2026-12-21'),
      mkPost('standalone'),
      mkPost('part-1', 'Argus Deep Dive', 1, '2026-12-20'),
    ]
    const all = groupSeries(posts)
    expect(all).toHaveLength(1)
    expect(all[0].slug).toBe(seriesSlug('Argus Deep Dive'))
    expect(all[0].posts.map((p) => p.slug)).toEqual(['part-1', 'part-2'])
    expect(findSeriesBySlug(posts, 'argus-deep-dive')?.posts).toHaveLength(2)
    expect(seriesForPost(posts, posts[0])?.index).toBe(1)
    expect(seriesForPost(posts, posts[1])).toBeNull()
  })
})

describe('moments RSS rendering', () => {
  it('renders valid RSS 2.0 items with tags and localized content', () => {
    const items: PublicMoment[] = [
      {
        id: '1',
        content: { en: 'Hello **world**', zh: '你好 **世界**' },
        tags: ['Release'],
        media: [],
        author: 'Deltropy',
        pinned: true,
        publishedAt: '2026-12-22T10:00:00.000Z',
      },
    ]
    const rssZh = renderMomentsRss(items, 'https://deltropy.com', 'Deltropy', 'zh')
    expect(rssZh).toContain('<rss version="2.0"')
    expect(rssZh).toContain('https://deltropy.com/moments#moment-1')
    expect(rssZh).toContain('<category>Release</category>')
    expect(rssZh).toContain('你好 **世界**')
  })
})
