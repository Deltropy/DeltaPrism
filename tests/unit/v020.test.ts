import { expect, test } from 'vitest'
import { ogImageUrl } from '../../src/lib/og'
import { ViewLimiter, viewFingerprint } from '../../src/lib/views'
import { importRequestSchema, pickLocalizedField, sanitizeImportRecord } from '../../src/lib/backup-import'
import { EDITORIAL_POSTS } from '../../src/lib/content/preset-posts'
import { reports } from '../../src/lib/content/reports'
import { presetVaultBody } from '../../src/lib/content/vault-body'

test('ogImageUrl builds safe query URLs and strips invalid accent colors', () => {
  const url = ogImageUrl({
    title: 'Inside Argus',
    category: 'Research',
    author: 'Deltropy',
    site: 'Deltropy',
    accent: '#2563eb',
  })
  expect(url).toContain('/api/og?')
  expect(url).toContain('title=Inside+Argus')
  expect(url).toContain('accent=%232563eb')

  const badAccent = ogImageUrl({ title: 'Test', accent: 'javascript:alert(1)' })
  expect(badAccent).not.toContain('accent=')
})

test('ViewLimiter deduplicates within window and allows recounting after expiry', () => {
  const limiter = new ViewLimiter()
  const key = viewFingerprint('post', 'introducing-argus', '127.0.0.1', 'Vitest')
  expect(limiter.shouldCount(key, 1000, 5000)).toBe(true)
  expect(limiter.shouldCount(key, 2000, 5000)).toBe(false)
  expect(limiter.shouldCount(key, 6500, 5000)).toBe(true)
})

test('backup import schema validates payloads and strips sensitive fields', () => {
  const parsed = importRequestSchema.safeParse({
    strategy: 'overwrite',
    restoreSettings: true,
    backup: {
      version: '0.1.7',
      siteSettings: { organization: 'Deltropy', registrationInviteCode: 'secret', id: 1 },
      collections: { posts: [{ id: 9, slug: 'hello', title: { en: 'Hello', 'zh-CN': '你好' } }] },
    },
  })
  expect(parsed.success).toBe(true)

  const sanitized = sanitizeImportRecord({
    id: 1,
    createdAt: '2026-01-01',
    registrationInviteCode: 'secret',
    slug: 'hello',
    notifySubscribers: true,
  })
  expect(sanitized).toEqual({ slug: 'hello' })
  expect(pickLocalizedField({ en: 'Hello', 'zh-CN': '你好' }, 'zh-CN')).toBe('你好')
})

test('presetVaultBody resolves all wikilinks in no-DB mode without leaving raw brackets', () => {
  const all = [...EDITORIAL_POSTS, ...reports]
  for (const slug of ['introducing-argus', 'argus-dual-loop']) {
    const resolved = presetVaultBody(slug, all)
    expect(resolved.markdown.en).not.toContain('[[')
    expect(resolved.markdown['zh-CN']).not.toContain('[[')
    expect(resolved.markdown['zh-CN']).toContain('](</news/')
    expect(resolved.links.length).toBeGreaterThanOrEqual(4)
    expect(resolved.backlinks.length).toBeGreaterThanOrEqual(1)
  }
})
