import { audited } from '@/lib/security/request'
import { requireConsoleApi, noStoreJson } from '@/lib/console-auth'

export async function GET(request: Request) {
  const auth = await requireConsoleApi(request, { adminOnly: true })
  if (!auth.ok) return auth.response

  const [webhooks, redirects, vaultJobs] = await Promise.all([
    auth.payload.find({ collection: 'webhooks', depth: 0, pagination: false, sort: '-createdAt', overrideAccess: true }),
    auth.payload.find({ collection: 'redirects', depth: 0, pagination: false, sort: '-createdAt', overrideAccess: true }),
    auth.payload.find({
      collection: 'vault-jobs',
      depth: 0,
      pagination: false,
      sort: '-updatedAt',
      select: { name: true, repo: true, branch: true, active: true, autoPublish: true, lastRun: true, lastSummary: true },
      overrideAccess: true,
    }),
  ])

  return noStoreJson({
    webhooks: webhooks.docs.map((w) => ({
      id: Number(w.id),
      name: w.name,
      channel: w.channel || 'custom',
      url: w.url,
      events: w.events || [],
      active: Boolean(w.active),
      createdAt: w.createdAt,
    })),
    redirects: redirects.docs.map((r) => ({
      id: Number(r.id),
      from: r.from,
      to: r.to,
      code: r.code || '308',
      active: Boolean(r.active),
    })),
    vaultJobs: vaultJobs.docs,
  })
}

async function handlePOST(request: Request) {
  const auth = await requireConsoleApi(request, { adminOnly: true })
  if (!auth.ok) return auth.response

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body) return noStoreJson({ error: 'Invalid JSON body' }, 400)

  try {
    if (body.kind === 'webhook') {
      const validChannels = new Set(['slack', 'discord', 'feishu', 'telegram', 'custom'])
      const channel = (typeof body.channel === 'string' && validChannels.has(body.channel) ? body.channel : 'custom') as
        | 'slack'
        | 'discord'
        | 'feishu'
        | 'telegram'
        | 'custom'
      const created = await auth.payload.create({
        collection: 'webhooks',
        overrideAccess: true,
        data: {
          name: String(body.name || '').trim(),
          channel,
          url: String(body.url || '').trim(),
          events: Array.isArray(body.events) && body.events.length ? (body.events as ('post.published' | 'announcement.published')[]) : ['post.published'],
          active: body.active !== false,
        },
      })
      return noStoreJson({ ok: true, id: created.id }, 201)
    }
    if (body.kind === 'redirect') {
      const validCodes = new Set(['308', '301', '307', '302'])
      const code = (typeof body.code === 'string' && validCodes.has(body.code) ? body.code : '308') as
        | '308'
        | '301'
        | '307'
        | '302'
      const created = await auth.payload.create({
        collection: 'redirects',
        overrideAccess: true,
        data: {
          from: String(body.from || '').trim(),
          to: String(body.to || '').trim(),
          code,
          active: body.active !== false,
        },
      })
      return noStoreJson({ ok: true, id: created.id }, 201)
    }
    return noStoreJson({ error: 'Unknown kind' }, 400)
  } catch (err) {
    return noStoreJson({ error: err instanceof Error ? err.message : 'Creation failed' }, 400)
  }
}

async function handlePATCH(request: Request) {
  const auth = await requireConsoleApi(request, { adminOnly: true })
  if (!auth.ok) return auth.response
  const body = (await request.json().catch(() => null)) as { kind?: 'webhook' | 'redirect'; id?: number; active?: boolean } | null
  if (!body || typeof body.id !== 'number' || typeof body.active !== 'boolean') {
    return noStoreJson({ error: 'Invalid payload' }, 400)
  }
  const collection = body.kind === 'webhook' ? 'webhooks' : body.kind === 'redirect' ? 'redirects' : null
  if (!collection) return noStoreJson({ error: 'Invalid kind' }, 400)
  await auth.payload.update({ collection, id: body.id, data: { active: body.active }, overrideAccess: true })
  return noStoreJson({ ok: true })
}

async function handleDELETE(request: Request) {
  const auth = await requireConsoleApi(request, { adminOnly: true })
  if (!auth.ok) return auth.response
  const body = (await request.json().catch(() => null)) as { kind?: 'webhook' | 'redirect'; id?: number } | null
  if (!body || typeof body.id !== 'number') return noStoreJson({ error: 'Invalid payload' }, 400)
  const collection = body.kind === 'webhook' ? 'webhooks' : body.kind === 'redirect' ? 'redirects' : null
  if (!collection) return noStoreJson({ error: 'Invalid kind' }, 400)
  await auth.payload.delete({ collection, id: body.id, overrideAccess: true })
  return noStoreJson({ ok: true })
}

export const POST=audited('integrations',handlePOST)

export const PATCH=audited('integrations',handlePATCH)

export const DELETE=audited('integrations',handleDELETE)
