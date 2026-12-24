import { audited,identify } from '@/lib/security/request'
import { NextResponse } from 'next/server'
import { cms } from '@/lib/public-content'
import { isAdminUser } from '@/lib/access'
import { importRequestSchema, pickLocalizedField, sanitizeImportRecord } from '@/lib/backup-import'

interface CollectionSummary {
  created: number
  updated: number
  skipped: number
  errors: number
}

const RESTORABLE_COLLECTIONS = [
  { name: 'posts', key: 'slug', localized: ['title', 'excerpt', 'markdown', 'body'] },
  { name: 'pages', key: 'slug', localized: ['title', 'description', 'layout'] },
  { name: 'studies', key: 'slug', localized: ['title', 'method', 'finding', 'limit', 'paperHtml'] },
  { name: 'redirects', key: 'from', localized: [] },
  { name: 'subscribers', key: 'email', localized: [] },
  { name: 'webhooks', key: 'url', localized: [] },
  { name: 'links', key: 'url', localized: ['title', 'description'] },
  { name: 'members', key: 'name', localized: [] },
  { name: 'announcements', key: 'id', localized: ['title'] },
] as const

function materializeLocale(
  record: Record<string, unknown>,
  localizedFields: readonly string[],
  locale: 'en' | 'zh-CN',
): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(record)) {
    out[k] = localizedFields.includes(k) ? pickLocalizedField(v, locale) : v
  }
  return out
}

async function handlePOST(request: Request) {
  try {
    const payload = await cms()
    if (!payload) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    const { user } = await payload.auth({ headers: request.headers })
    if(user)identify(request,payload,Number(user.id))
    if (!user || !isAdminUser(user)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const body = await request.json().catch(() => null)
    const parsed = importRequestSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid backup payload', issues: parsed.error.issues.slice(0, 8) },
        { status: 400 },
      )
    }

    const { strategy, restoreSettings, backup } = parsed.data
    const summary: Record<string, CollectionSummary> = {}
    let settingsRestored = false

    if (restoreSettings && backup.siteSettings) {
      try {
        const cleanSettings = sanitizeImportRecord(backup.siteSettings)
        await payload.updateGlobal({
          slug: 'site-settings',
          data: cleanSettings as never,
          overrideAccess: true,
        })
        settingsRestored = true
      } catch {
        settingsRestored = false
      }
    }

    for (const spec of RESTORABLE_COLLECTIONS) {
      const rows = backup.collections?.[spec.name]
      if (!rows?.length) continue
      const stats: CollectionSummary = { created: 0, updated: 0, skipped: 0, errors: 0 }

      for (const rawDoc of rows) {
        try {
          const clean = sanitizeImportRecord(rawDoc)
          const matchVal = spec.key !== 'id' ? clean[spec.key] : undefined
          let existingId: number | string | undefined

          if (typeof matchVal === 'string' && matchVal.trim()) {
            const found = await payload.find({
              collection: spec.name as never,
              where: { [spec.key]: { equals: matchVal } },
              limit: 1,
              depth: 0,
              draft: true,
              overrideAccess: true,
            })
            existingId = (found.docs[0] as { id?: number | string } | undefined)?.id
          }

          if (existingId !== undefined && strategy === 'skip') {
            stats.skipped++
            continue
          }

          const enData = materializeLocale(clean, spec.localized, 'en')
          if (existingId !== undefined) {
            await payload.update({
              collection: spec.name as never,
              id: existingId,
              locale: 'en',
              data: enData as never,
              overrideAccess: true,
            })
            if (spec.localized.length > 0) {
              const zhData = materializeLocale(clean, spec.localized, 'zh-CN')
              await payload.update({
                collection: spec.name as never,
                id: existingId,
                locale: 'zh-CN',
                data: zhData as never,
                overrideAccess: true,
              })
            }
            stats.updated++
          } else {
            const created = (await payload.create({
              collection: spec.name as never,
              locale: 'en',
              data: enData as never,
              overrideAccess: true,
            })) as { id: number | string }
            if (spec.localized.length > 0 && created?.id !== undefined) {
              const zhData = materializeLocale(clean, spec.localized, 'zh-CN')
              await payload.update({
                collection: spec.name as never,
                id: created.id,
                locale: 'zh-CN',
                data: zhData as never,
                overrideAccess: true,
              })
            }
            stats.created++
          }
        } catch {
          stats.errors++
        }
      }

      summary[spec.name] = stats
    }

    return NextResponse.json({
      ok: true,
      strategy,
      settingsRestored,
      summary,
    })
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Import failed' },
      { status: 500 },
    )
  }
}

export const POST=audited('import',handlePOST)
