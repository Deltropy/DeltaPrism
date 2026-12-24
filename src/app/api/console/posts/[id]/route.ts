import { audited } from '@/lib/security/request'
import { postFields } from '@/lib/console-post-fields'
import { requireConsoleApi, noStoreJson } from '@/lib/console-auth'

function loc(val: unknown): { en: string; zh: string } {
  if (typeof val === 'string') return { en: val, zh: val }
  if (val && typeof val === 'object') {
    const rec = val as Record<string, unknown>
    return {
      en: typeof rec.en === 'string' ? rec.en : '',
      zh: typeof rec['zh-CN'] === 'string' ? rec['zh-CN'] : '',
    }
  }
  return { en: '', zh: '' }
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireConsoleApi(request)
  if (!auth.ok) return auth.response
  const { id } = await params
  const numId = Number(id)
  if (!Number.isInteger(numId) || numId <= 0) return noStoreJson({ error: 'Invalid id' }, 400)

  const doc = await auth.payload.findByID({
    collection: 'posts',
    id: numId,
    locale: 'all',
    draft: true,
    depth: 0,
    disableErrors: true,
    overrideAccess: true,
  })
  if (!doc) return noStoreJson({ error: 'Not found' }, 404)

  const title = loc(doc.title)
  const excerpt = loc(doc.excerpt)
  const markdown = loc(doc.markdown)
  return noStoreJson({
    doc: {
      id: Number(doc.id),
      slug: String(doc.slug || ''),
      titleEn: title.en,
      titleZh: title.zh,
      excerptEn: excerpt.en,
      excerptZh: excerpt.zh,
      markdownEn: markdown.en,
      markdownZh: markdown.zh,
      category: String(doc.category || 'product'),
      tags: Array.isArray(doc.tags) ? doc.tags : [],
      author: doc.author || '',
      authors: (doc.authors || []).map(m=>typeof m==='number'?m:m.id),
      cover: typeof doc.cover==='object'?doc.cover?.id ?? null:doc.cover ?? null,
      coverStyle:doc.coverStyle || 'auto',
      aliases:doc.aliases || [],
      vaultPath:doc.vaultPath || '',
      featured: Boolean(doc.featured),
      series: doc.series || '',
      seriesOrder: doc.seriesOrder ?? null,
      passwordProtected: Boolean(doc.passwordProtected),
      passwordHint: doc.passwordHint || '',
      publishedAt: doc.publishedAt || '',
      status: doc._status === 'published' ? 'published' : 'draft',
      readingMinutes: doc.readingMinutes ?? 1,
      views: typeof doc.views === 'number' ? doc.views : 0,
    },
  })
}

async function handlePATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireConsoleApi(request)
  if (!auth.ok) return auth.response
  const { id } = await params
  const numId = Number(id)
  if (!Number.isInteger(numId) || numId <= 0) return noStoreJson({ error: 'Invalid id' }, 400)

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body) return noStoreJson({ error: 'Invalid JSON body' }, 400)

  const status = body.status === 'published' ? 'published' : 'draft'
  const titleEn = typeof body.titleEn === 'string' ? body.titleEn.trim() : ''
  const titleZh = typeof body.titleZh === 'string' ? body.titleZh.trim() : ''

  try {
    const enData: Record<string, unknown> = {
      _status: status,
      title: titleEn || titleZh,
      excerpt: typeof body.excerptEn === 'string' ? body.excerptEn : '',
      markdown: typeof body.markdownEn === 'string' ? body.markdownEn : '',
      category: typeof body.category === 'string' ? body.category : 'product',
      tags: Array.isArray(body.tags) ? body.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0) : [],
      ...postFields(body),
      featured: Boolean(body.featured),
      series: typeof body.series === 'string' && body.series.trim() ? body.series.trim() : null,
      seriesOrder: typeof body.seriesOrder === 'number' && Number.isFinite(body.seriesOrder) ? body.seriesOrder : null,
      passwordProtected: Boolean(body.passwordProtected),
      passwordHint: typeof body.passwordHint === 'string' && body.passwordHint.trim() ? body.passwordHint.trim() : null,
      notifySubscribers: body.notifySubscribers === true,
    }
    if (typeof body.slug === 'string' && body.slug.trim()) enData.slug = body.slug.trim()
    if (typeof body.accessPassword === 'string' && body.accessPassword.trim()) {
      enData.accessPassword = body.accessPassword.trim()
    }
    if (typeof body.publishedAt === 'string') {
      enData.publishedAt = body.publishedAt.trim() || (status === 'published' ? new Date().toISOString() : null)
    }

    const updated = await auth.payload.update({
      collection: 'posts',
      id: numId,
      locale: 'en',
      draft: status !== 'published',
      overrideAccess: true,
      data: enData as never,
    })

    await auth.payload.update({
      collection: 'posts',
      id: numId,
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

    return noStoreJson({ ok: true, id: updated.id, slug: updated.slug })
  } catch (err) {
    return noStoreJson({ error: err instanceof Error ? err.message : 'Failed to update post' }, 400)
  }
}

async function handleDELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireConsoleApi(request)
  if (!auth.ok) return auth.response
  const { id } = await params
  const numId = Number(id)
  if (!Number.isInteger(numId) || numId <= 0) return noStoreJson({ error: 'Invalid id' }, 400)

  await auth.payload.delete({ collection: 'posts', id: numId, overrideAccess: true })
  return noStoreJson({ ok: true })
}

export const PATCH=audited('posts',handlePATCH)

export const DELETE=audited('posts',handleDELETE)
