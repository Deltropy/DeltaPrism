import { audited } from '@/lib/security/request'
import { postFields } from '@/lib/console-post-fields'
import { requireConsoleApi, noStoreJson } from '@/lib/console-auth'

function loc(val: unknown): { en: string; zh: string } {
  if (typeof val === 'string') return { en: val, zh: val }
  if (val && typeof val === 'object') {
    const rec = val as Record<string, unknown>
    const en = typeof rec.en === 'string' ? rec.en : ''
    const zh = typeof rec['zh-CN'] === 'string' ? rec['zh-CN'] : ''
    return { en, zh }
  }
  return { en: '', zh: '' }
}

function slugify(input: string) {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
}

export async function GET(request: Request) {
  const auth = await requireConsoleApi(request)
  if (!auth.ok) return auth.response

  const url = new URL(request.url)
  const q = (url.searchParams.get('q') || '').trim().toLowerCase()
  const status = url.searchParams.get('status') || 'all'
  const category = url.searchParams.get('category') || 'all'

  const { docs } = await auth.payload.find({
    collection: 'posts',
    locale: 'all',
    draft: true,
    depth: 0,
    pagination: false,
    sort: '-updatedAt',
    overrideAccess: true,
  })

  const items = docs
    .map((doc) => {
      const title = loc(doc.title)
      const excerpt = loc(doc.excerpt)
      return {
        id: Number(doc.id),
        slug: String(doc.slug || ''),
        title,
        excerpt,
        category: String(doc.category || 'product'),
        tags: Array.isArray(doc.tags) ? doc.tags : [],
        status: doc._status === 'published' ? 'published' : 'draft',
        featured: Boolean(doc.featured),
        series: doc.series || '',
        seriesOrder: doc.seriesOrder ?? null,
        passwordProtected: Boolean(doc.passwordProtected),
        views: typeof doc.views === 'number' ? doc.views : 0,
        readingMinutes: doc.readingMinutes ?? 1,
        publishedAt: doc.publishedAt || null,
        updatedAt: doc.updatedAt,
      }
    })
    .filter((item) => {
      if (status !== 'all' && item.status !== status) return false
      if (category !== 'all' && item.category !== category) return false
      if (q) {
        const hay = `${item.title.en} ${item.title.zh} ${item.slug} ${item.series} ${item.tags.join(' ')}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

  return noStoreJson({ docs: items })
}

async function handlePOST(request: Request) {
  const auth = await requireConsoleApi(request)
  if (!auth.ok) return auth.response

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body) return noStoreJson({ error: 'Invalid JSON body' }, 400)

  const titleEn = typeof body.titleEn === 'string' ? body.titleEn.trim() : ''
  const titleZh = typeof body.titleZh === 'string' ? body.titleZh.trim() : ''
  if (!titleEn && !titleZh) return noStoreJson({ error: 'Title is required' }, 400)

  const rawSlug = typeof body.slug === 'string' ? body.slug.trim() : ''
  const baseSlug = rawSlug || slugify(titleEn || titleZh) || `post-${Date.now().toString(36)}`
  const status = body.status === 'published' ? 'published' : 'draft'
  const publishedAt =
    typeof body.publishedAt === 'string' && body.publishedAt.trim()
      ? body.publishedAt.trim()
      : status === 'published'
        ? new Date().toISOString()
        : undefined

  try {
    const created = await auth.payload.create({
      collection: 'posts',
      locale: 'en',
      draft: status !== 'published',
      overrideAccess: true,
      data: {
        title: titleEn || titleZh,
        slug: baseSlug,
        excerpt: typeof body.excerptEn === 'string' ? body.excerptEn : '',
        markdown: typeof body.markdownEn === 'string' ? body.markdownEn : '',
        category: (typeof body.category === 'string' ? body.category : 'product') as 'product',
        tags: Array.isArray(body.tags) ? body.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0) : [],
        ...postFields(body),
        featured: Boolean(body.featured),
        series: typeof body.series === 'string' && body.series.trim() ? body.series.trim() : undefined,
        seriesOrder: typeof body.seriesOrder === 'number' && Number.isFinite(body.seriesOrder) ? body.seriesOrder : undefined,
        passwordProtected: Boolean(body.passwordProtected),
        accessPassword: typeof body.accessPassword === 'string' ? body.accessPassword : undefined,
        passwordHint: typeof body.passwordHint === 'string' && body.passwordHint.trim() ? body.passwordHint.trim() : undefined,
        notifySubscribers: body.notifySubscribers === true,
        publishedAt,
        _status: status,
      },
    })

    if (titleZh || typeof body.excerptZh === 'string' || typeof body.markdownZh === 'string') {
      await auth.payload.update({
        collection: 'posts',
        id: created.id,
        locale: 'zh-CN',
        draft: status !== 'published',
        overrideAccess: true,
        data: {
          title: titleZh || titleEn,
          excerpt: typeof body.excerptZh === 'string' ? body.excerptZh : '',
          markdown: typeof body.markdownZh === 'string' ? body.markdownZh : '',
          _status: status,
        },
      })
    }

    return noStoreJson({ ok: true, id: created.id, slug: created.slug }, 201)
  } catch (err) {
    return noStoreJson({ error: err instanceof Error ? err.message : 'Failed to create post' }, 400)
  }
}

export const POST=audited('posts',handlePOST)
