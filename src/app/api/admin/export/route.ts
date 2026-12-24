import { audited,identify } from '@/lib/security/request'
import { subscriberSelect } from '@/lib/subscription-preferences'
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { isAdminUser } from '@/lib/access'
import { APP_VERSION } from '@/config/version'

async function handleGET(request: Request) {
  try {
    const payload = await getPayload({ config })
    const { user } = await payload.auth({ headers: request.headers })
    if(user)identify(request,payload,Number(user.id))
    if (!user || !isAdminUser(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const [
      siteSettings,
      posts,
      pages,
      studies,
      announcements,
      members,
      subscribers,
      webhooks,
      redirects,
      links,
      media,
    ] = await Promise.all([
      payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true }),
      payload.find({ collection: 'posts', locale: 'all', draft: true, depth: 0, pagination: false, overrideAccess: true }),
      payload.find({ collection: 'pages', locale: 'all', draft: true, depth: 0, pagination: false, overrideAccess: true }),
      payload.find({ collection: 'studies', locale: 'all', draft: true, depth: 0, pagination: false, overrideAccess: true }),
      payload.find({ collection: 'announcements', locale: 'all', depth: 0, pagination: false, overrideAccess: true }),
      payload.find({ collection: 'members', depth: 0, pagination: false, overrideAccess: true }),
      payload.find({
        collection: 'subscribers',
        depth: 0,
        pagination: false,
        overrideAccess: true,
        select: subscriberSelect,
      }),
      payload.find({ collection: 'webhooks', depth: 0, pagination: false, overrideAccess: true }),
      payload.find({ collection: 'redirects', depth: 0, pagination: false, overrideAccess: true }),
      payload.find({ collection: 'links' as never, locale: 'all', depth: 0, pagination: false, overrideAccess: true }),
      payload.find({
        collection: 'media',
        depth: 0,
        pagination: false,
        overrideAccess: true,
        select: { filename: true, alt: true, mimeType: true, filesize: true, url: true, vaultPath: true, createdAt: true },
      }),
    ])

    const safeSettings = { ...(siteSettings as unknown as Record<string, unknown>) }
    delete safeSettings.registrationInviteCode

    const backup = {
      version: APP_VERSION,
      exportedAt: new Date().toISOString(),
      siteSettings: safeSettings,
      collections: {
        posts: posts.docs,
        pages: pages.docs,
        studies: studies.docs,
        announcements: announcements.docs,
        members: members.docs,
        subscribers: subscribers.docs,
        webhooks: webhooks.docs,
        redirects: redirects.docs,
        links: links.docs,
        media: media.docs,
      },
    }

    const day = new Date().toISOString().slice(0, 10)
    return new NextResponse(JSON.stringify(backup, null, 2), {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="deltaprism-backup-${day}.json"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Export failed' },
      { status: 500 },
    )
  }
}

export const GET=audited('export',handleGET)
