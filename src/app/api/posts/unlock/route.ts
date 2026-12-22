import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { z } from 'zod'
import { cms } from '@/lib/public-content'
import { visiblePosts } from '@/lib/posts-visibility'
import {
  UNLOCK_COOKIE,
  buildUnlockCookie,
  isPasswordHash,
  unlockLimiter,
  verifyPostPassword,
} from '@/lib/post-password'

const schema = z.object({
  slug: z.string().trim().min(1).max(160).regex(/^[a-zA-Z0-9._-]+$/),
  password: z.string().min(1).max(128),
})

export async function POST(request: Request) {
  const raw = await request.json().catch(() => null)
  const parsed = schema.safeParse(raw)
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 })
  }

  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'unknown'
  if (!unlockLimiter.allow(`${ip}:${parsed.data.slug}`)) {
    return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 })
  }

  const client = await cms()
  if (!client) {
    return NextResponse.json({ ok: false, error: 'unavailable' }, { status: 503 })
  }

  const { docs: [doc] } = await client.find({
    collection: 'posts',
    depth: 0,
    limit: 1,
    draft: false,
    overrideAccess: true,
    where: { and: [{ slug: { equals: parsed.data.slug } }, visiblePosts()] },
  })

  const record = doc as unknown as {
    passwordProtected?: boolean | null
    passwordHash?: string | null
  } | undefined

  if (!record || !record.passwordProtected || !isPasswordHash(record.passwordHash)) {
    return NextResponse.json({ ok: false, error: 'not_protected' }, { status: 404 })
  }

  if (!verifyPostPassword(parsed.data.password, record.passwordHash)) {
    return NextResponse.json({ ok: false, error: 'wrong_password' }, { status: 401 })
  }

  const store = await cookies()
  const existing = store.get(UNLOCK_COOKIE)?.value
  const nextCookie = buildUnlockCookie(existing, parsed.data.slug, record.passwordHash)

  const response = NextResponse.json({ ok: true })
  response.cookies.set(UNLOCK_COOKIE, nextCookie, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 7 * 24 * 60 * 60,
  })
  return response
}
