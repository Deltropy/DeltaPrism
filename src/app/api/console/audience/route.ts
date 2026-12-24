import { audited } from '@/lib/security/request'
import { requireConsoleApi, noStoreJson } from '@/lib/console-auth'
import { subscriberSelect } from '@/lib/subscription-preferences'

export async function GET(request: Request) {
  const auth = await requireConsoleApi(request)
  if (!auth.ok) return auth.response

  const [subscribers, members, users] = await Promise.all([
    auth.payload.find({
      collection: 'subscribers',
      depth: 0,
      pagination: false,
      sort: '-createdAt',
      select: subscriberSelect,
      overrideAccess: true,
    }),
    auth.payload.find({
      collection: 'members',
      depth: 1,
      pagination: false,
      sort: ['priority', 'name'],
      overrideAccess: true,
    }),
    auth.isAdmin
      ? auth.payload.find({
          collection: 'users',
          depth: 0,
          pagination: false,
          sort: '-createdAt',
          select: { email: true, name: true, role: true, approvalStatus: true, createdAt: true },
          overrideAccess: true,
        })
      : Promise.resolve({ docs: [] }),
  ])

  return noStoreJson({
    isAdmin: auth.isAdmin,
    subscribers: subscribers.docs,
    members: members.docs.map((m) => ({
      id: Number(m.id),
      name: m.name,
      position: m.position || '',
      bio: m.bio || '',
      website: m.website || '',
      listed: Boolean(m.listed),
      photo: typeof m.avatar === 'object' && m.avatar ? m.avatar.url || null : null,
    })),
    users: users.docs,
  })
}

async function handlePATCH(request: Request) {
  const auth = await requireConsoleApi(request, { adminOnly: true })
  if (!auth.ok) return auth.response

  const body = (await request.json().catch(() => null)) as {
    kind?: 'user' | 'subscriber' | 'member'
    id?: number
    approvalStatus?: 'pending' | 'approved' | 'rejected'
    role?: 'admin' | 'editor' | 'member'
    active?: boolean
    listed?: boolean
  } | null
  if (!body || typeof body.id !== 'number') return noStoreJson({ error: 'Invalid payload' }, 400)

  try {
    if (body.kind === 'user') {
      const data: Record<string, unknown> = {}
      if (body.approvalStatus) data.approvalStatus = body.approvalStatus
      if (body.role) data.role = body.role
      await auth.payload.update({ collection: 'users', id: body.id, data: data as never, overrideAccess: true })
      return noStoreJson({ ok: true })
    }
    if (body.kind === 'subscriber' && typeof body.active === 'boolean') {
      await auth.payload.update({ collection: 'subscribers', id: body.id, data: { active: body.active }, overrideAccess: true })
      return noStoreJson({ ok: true })
    }
    if (body.kind === 'member' && typeof body.listed === 'boolean') {
      await auth.payload.update({ collection: 'members', id: body.id, data: { listed: body.listed }, overrideAccess: true })
      return noStoreJson({ ok: true })
    }
    return noStoreJson({ error: 'Unsupported action' }, 400)
  } catch (err) {
    return noStoreJson({ error: err instanceof Error ? err.message : 'Update failed' }, 400)
  }
}

async function handleDELETE(request: Request) {
  const auth = await requireConsoleApi(request, { adminOnly: true })
  if (!auth.ok) return auth.response

  const body = (await request.json().catch(() => null)) as { kind?: 'subscriber'; id?: number } | null
  if (!body || body.kind !== 'subscriber' || typeof body.id !== 'number') {
    return noStoreJson({ error: 'Invalid payload' }, 400)
  }
  await auth.payload.delete({ collection: 'subscribers', id: body.id, overrideAccess: true })
  return noStoreJson({ ok: true })
}

export const PATCH=audited('audience',handlePATCH)

export const DELETE=audited('audience',handleDELETE)
