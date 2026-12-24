import { audited,identify } from '@/lib/security/request'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { bulkRequestSchema, canRunBulk, executeBulkOperation } from '@/lib/bulk'

async function handlePOST(request: Request) {
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: request.headers })
    if(user)identify(request,payload,Number(user.id))
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json().catch(() => null)
    const parsed = bulkRequestSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid bulk request' },
        { status: 400 },
      )
    }

    if (!canRunBulk(user, parsed.data.collection)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const result = await executeBulkOperation(payload, user, parsed.data)
    return NextResponse.json({ ok: true, ...result })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Bulk operation failed' },
      { status: 400 },
    )
  }
}

export const POST=audited('bulk',handlePOST)
