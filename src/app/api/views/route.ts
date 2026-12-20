import { NextResponse } from 'next/server'
import { z } from 'zod'
import { cms, settings } from '@/lib/public-content'
import { globalViewLimiter, viewFingerprint } from '@/lib/views'

const schema = z.object({
  kind: z.enum(['post', 'study']),
  slug: z.string().trim().min(1).max(160).regex(/^[a-zA-Z0-9._-]+$/),
})

export async function POST(request: Request) {
  try {
    const raw = await request.json().catch(() => null)
    const parsed = schema.safeParse(raw)
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: 'Invalid payload' }, { status: 400 })
    }

    const s = (await settings()) as Record<string, unknown>
    if (!s.enableViewCounts) {
      return NextResponse.json({ ok: true, counted: false })
    }

    const client = await cms()
    if (!client) {
      return NextResponse.json({ ok: true, counted: false })
    }

    const ip =
      request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
      request.headers.get('x-real-ip')?.trim() ||
      'unknown'
    const ua = request.headers.get('user-agent') || ''
    const key = viewFingerprint(parsed.data.kind, parsed.data.slug, ip, ua)
    if (!globalViewLimiter.shouldCount(key)) {
      return NextResponse.json({ ok: true, counted: false })
    }

    const collection = parsed.data.kind === 'post' ? 'posts' : 'studies'
    const { docs } = await client.find({
      collection,
      where: { slug: { equals: parsed.data.slug } },
      limit: 1,
      depth: 0,
      overrideAccess: true,
    })
    const doc = docs[0] as { id: number | string; views?: number | null } | undefined
    if (!doc) {
      return NextResponse.json({ ok: false, error: 'Not found' }, { status: 404 })
    }

    const nextViews = (typeof doc.views === 'number' && Number.isFinite(doc.views) ? doc.views : 0) + 1
    await client.update({
      collection,
      id: doc.id,
      data: { views: nextViews } as never,
      overrideAccess: true,
      context: { skipHooks: true },
    })

    return NextResponse.json({ ok: true, counted: true, views: nextViews })
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
