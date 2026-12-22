import { describe, expect, it } from 'vitest'
import { renderLlmsFullTxt, renderLlmsTxt, type LlmsInput } from '@/lib/llms'
import { preferenceKey, preferencesUrl, validPreferenceKey } from '@/lib/subscription-link'

const sample: LlmsInput = {
  base: 'https://deltropy.com',
  title: 'Deltropy',
  description: 'Open research and developer tools.',
  products: [{ name: 'Argus', path: '/product/argus', summary: 'Stay up to date on key questions.' }],
  docs: [{ title: 'Argus Guide', path: '/developers/argus', description: 'Quickstart guide.' }],
  posts: [
    {
      slug: 'introducing-argus',
      category: 'product',
      publishedAt: '2026-12-20',
      title: { en: 'Introducing Argus', zh: '发布 Argus' },
      excerpt: { en: 'Start with a research question.', zh: '从一个调研问题出发。' },
      author: 'Deltropy',
      featured: true,
      tags: ['Argus', 'Research'],
      accentHue: 210,
      readingMinutes: 4,
      sections: [],
    },
  ],
  bodies: {
    'introducing-argus': '## Overview\n\nArgus tracks evolving sources.',
  },
}

describe('llms.txt rendering', () => {
  it('renders structured llms.txt index with products, docs, and posts', () => {
    const out = renderLlmsTxt(sample)
    expect(out).toContain('# Deltropy')
    expect(out).toContain('https://deltropy.com/llms-full.txt')
    expect(out).toContain('- [Argus](https://deltropy.com/product/argus): Stay up to date on key questions.')
    expect(out).toContain('- [Argus Guide](https://deltropy.com/developers/argus): Quickstart guide.')
    expect(out).toContain('- [Introducing Argus](https://deltropy.com/news/introducing-argus) (2026-12-20)')
  })

  it('renders full article markdown in llms-full.txt', () => {
    const out = renderLlmsFullTxt(sample)
    expect(out).toContain('# Full Articles')
    expect(out).toContain('## Introducing Argus')
    expect(out).toContain('Argus tracks evolving sources.')
  })
})

describe('subscription preference key', () => {
  it('generates and verifies signed preference keys', () => {
    process.env.PAYLOAD_SECRET = 'test-secret-for-llms-and-sub-key-check'
    const sub = { id: 42, email: 'reader@example.com', requested: '2026-12-22T00:00:00.000Z' }
    const key = preferenceKey(sub)
    expect(key).toMatch(/^42\.[a-f0-9]{64}$/)
    expect(preferencesUrl('https://deltropy.com', sub)).toBe(`https://deltropy.com/subscription#${key}`)
    expect(validPreferenceKey(sub, key.split('.')[1])).toBe(true)
    expect(validPreferenceKey({ ...sub, email: 'other@example.com' }, key.split('.')[1])).toBe(false)
  })
})
