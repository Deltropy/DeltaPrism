import { seedPages } from './seed-pages'
import { getAllStudies } from '../lib/content/studies'
import { reportBaseMarkdown, reports } from '../lib/content/reports'
import { getPayload } from 'payload'
import config from '../payload.config'
import { EDITORIAL_POSTS } from '../lib/content/preset-posts'
import { seedBody } from '../lib/content/seed-body'

function normalizeBody(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalizeBody)
  if (value && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([key]) => key !== 'id')
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, item]) => [key, normalizeBody(item)])
    return Object.fromEntries(entries)
  }
  return value
}

function sameBody(left: unknown, right: unknown) {
  return JSON.stringify(normalizeBody(left)) === JSON.stringify(normalizeBody(right))
}

async function run() {
  if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL before seeding.')
  const payload = await getPayload({ config })
  if (process.env.SITE_PRESET !== 'deltropy') {
    await payload.destroy()
    return
  }
  await seedPages(payload)
  let seededStudies = 0
  for (const study of getAllStudies()) {
    const existing = await payload.find({
      collection: 'studies',
      where: { slug: { equals: study.slug } },
      limit: 1,
      draft: true,
      depth: 0,
    })
    if (existing.docs.length) continue
    const saved = await payload.create({
      collection: 'studies',
      locale: 'en',
      context: { seed: true },
      data: {
        code: study.code,
        slug: study.slug,
        order: study.id,
        title: study.titles.en,
        author: 'Deltropy Research',
        reportUrl: study.reportUrl || undefined,
        method: study.summaries.en.method,
        finding: study.summaries.en.finding,
        limit: study.summaries.en.limit,
        metricsUnit: study.metricsUnit || undefined,
        metrics: study.metrics,
        analysis: study.analysis as unknown as Record<string, unknown>,
        paperHtml: study.paperEn || undefined,
        _status: 'published',
      },
    })
    await payload.update({
      collection: 'studies',
      id: saved.id,
      locale: 'zh-CN',
      context: { seed: true },
      data: {
        title: study.titles['zh-CN'],
        method: study.summaries['zh-CN'].method,
        finding: study.summaries['zh-CN'].finding,
        limit: study.summaries['zh-CN'].limit,
        paperHtml: study.paperZh || undefined,
        _status: 'published',
      },
    })
    seededStudies++
  }
  if (seededStudies) console.log(`Seeded ${seededStudies} studies.`)
  let created = 0
  let filled = 0
  for (const post of [...EDITORIAL_POSTS, ...reports]) {
    const { docs } = await payload.find({
      collection: 'posts', where: { slug: { equals: post.slug } },
      limit: 1, locale: 'all', draft: true, depth: 0,
    })
    const existing = docs[0]
    let id = existing?.id
    for (const locale of ['en', 'zh-CN'] as const) {
      const language = locale === 'en' ? 'en' : 'zh'
      const data = {
        title: post.title[language], excerpt: post.excerpt[language],
        ...(post.markdown ? { markdown: post.markdown[locale] } : { body: seedBody(post, language) }),
      }
      if (!id) {
        const saved = await payload.create({
          collection: 'posts', locale, context: {seed:true},
          data: {
            ...data, author: post.author, tags: post.tags, readingMinutes: post.readingMinutes, slug: post.slug, category: post.category, publishedAt: post.publishedAt,
            featured: Boolean(post.featured), _status: 'published',
          },
        })
        id = saved.id
        created++
        continue
      }
      // Only backfill or upgrade untouched samples. Keep drafts and editor changes intact.
      if (existing) {
        if (existing._status !== 'published') continue
        const local = await payload.findByID({
          collection: 'posts', id, locale, fallbackLocale: false, depth: 0,
        })
        const editorialBase = post.sections.length ? seedBody(post, language) : null
        const reportBase = reportBaseMarkdown.get(post.slug)?.[locale]
        if (post.markdown && editorialBase) {
          // Upgrade untouched rich-text preset articles to the linked Markdown version.
          if (local.markdown) continue
          if (local.title !== data.title || local.excerpt !== data.excerpt) continue
          if (!sameBody(local.body, editorialBase)) continue
          await payload.update({
            collection: 'posts', id, locale, data: { markdown: post.markdown[locale] }, context: { seed: true },
          })
          filled++
          continue
        }
        if (post.markdown && reportBase) {
          // Upgrade untouched preset reports whose Markdown still matches the previous baseline.
          if (local.markdown !== reportBase) continue
          if (local.title !== data.title || local.excerpt !== data.excerpt) continue
          await payload.update({
            collection: 'posts', id, locale, data: { markdown: post.markdown[locale] }, context: { seed: true },
          })
          filled++
          continue
        }
        if (local.markdown || local.body || (local.title && local.title !== data.title) ||
          (local.excerpt && local.excerpt !== data.excerpt)) continue
      }
      await payload.update({ collection: 'posts', id, locale, data, context: {seed:true} })
      filled++
    }
  }
  console.log(`Created ${created} posts and populated ${filled} localized bodies.`)
  await payload.destroy()
}

await run().catch((err) => {
  console.error(err)
  process.exit(1)
})
