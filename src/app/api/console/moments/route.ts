import { audited } from '@/lib/security/request'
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

export async function GET(request: Request) {
  const auth = await requireConsoleApi(request)
  if (!auth.ok) return auth.response

  const { docs } = await auth.payload.find({
    collection: 'moments',
    locale: 'all',
    depth: 0,
    pagination: false,
    sort: '-publishedAt',
    overrideAccess: true,
  })

  return noStoreJson({
    docs: docs.map((doc) => ({
      id: Number(doc.id),
      content: loc(doc.content),
      tags: Array.isArray(doc.tags) ? doc.tags : [],
      author: doc.author || '',
      pinned: Boolean(doc.pinned),
      published: Boolean(doc.published),
      publishedAt: doc.publishedAt || doc.createdAt,
    })),
  })
}

async function handlePOST(request: Request) {
  const auth = await requireConsoleApi(request)
  if (!auth.ok) return auth.response

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body) return noStoreJson({ error: 'Invalid JSON body' }, 400)

  const contentEn = typeof body.contentEn === 'string' ? body.contentEn.trim() : ''
  const contentZh = typeof body.contentZh === 'string' ? body.contentZh.trim() : ''
  if (!contentEn && !contentZh) return noStoreJson({ error: 'Content is required' }, 400)

  try {
    const created = await auth.payload.create({
      collection: 'moments',
      locale: 'en',
      overrideAccess: true,
      data: {
        content: contentEn || contentZh,
        tags: Array.isArray(body.tags) ? body.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0) : [],
        author: typeof body.author === 'string' && body.author.trim() ? body.author.trim() : auth.user.name || undefined,
        pinned: Boolean(body.pinned),
        published: body.published !== false,
        publishedAt: typeof body.publishedAt === 'string' && body.publishedAt.trim() ? body.publishedAt : new Date().toISOString(),
      },
    })

    if (contentZh) {
      await auth.payload.update({
        collection: 'moments',
        id: created.id,
        locale: 'zh-CN',
        overrideAccess: true,
        data: { content: contentZh },
      })
    }

    return noStoreJson({ ok: true, id: created.id }, 201)
  } catch (err) {
    return noStoreJson({ error: err instanceof Error ? err.message : 'Failed to create moment' }, 400)
  }
}

export const POST=audited('moments',handlePOST)
