import { audited } from '@/lib/security/request'
import { requireConsoleApi, noStoreJson } from '@/lib/console-auth'

async function handlePATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireConsoleApi(request)
  if (!auth.ok) return auth.response
  const { id } = await params
  const numId = Number(id)
  if (!Number.isInteger(numId) || numId <= 0) return noStoreJson({ error: 'Invalid id' }, 400)

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body) return noStoreJson({ error: 'Invalid JSON body' }, 400)

  try {
    const enData: Record<string, unknown> = {}
    const en=typeof body.contentEn==='string'?body.contentEn.trim():undefined
    const zh=typeof body.contentZh==='string'?body.contentZh.trim():undefined
    if(en!==undefined && zh!==undefined && !en && !zh)return noStoreJson({error:'Content is required'},400)
    if(en!==undefined)enData.content=en || zh
    if (Array.isArray(body.tags)) enData.tags = body.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)
    if (typeof body.pinned === 'boolean') enData.pinned = body.pinned
    if (typeof body.published === 'boolean') enData.published = body.published
    if (typeof body.author === 'string') enData.author = body.author.trim()

    if (Object.keys(enData).length) {
      await auth.payload.update({
        collection: 'moments',
        id: numId,
        locale: 'en',
        overrideAccess: true,
        data: enData as never,
      })
    }
    if (typeof body.contentZh === 'string') {
      await auth.payload.update({
        collection: 'moments',
        id: numId,
        locale: 'zh-CN',
        overrideAccess: true,
        data: { content: zh || en },
      })
    }
    return noStoreJson({ ok: true })
  } catch (err) {
    return noStoreJson({ error: err instanceof Error ? err.message : 'Update failed' }, 400)
  }
}

async function handleDELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireConsoleApi(request)
  if (!auth.ok) return auth.response
  const { id } = await params
  const numId = Number(id)
  if (!Number.isInteger(numId) || numId <= 0) return noStoreJson({ error: 'Invalid id' }, 400)

  await auth.payload.delete({ collection: 'moments', id: numId, overrideAccess: true })
  return noStoreJson({ ok: true })
}

export const PATCH=audited('moments',handlePATCH)

export const DELETE=audited('moments',handleDELETE)
