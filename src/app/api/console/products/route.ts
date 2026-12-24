import { audited } from '@/lib/security/request'
import { requireConsoleApi, noStoreJson } from '@/lib/console-auth'
import { defaultProducts } from '@/lib/products'
import { demo } from '@/lib/preset'

export async function GET(request: Request) {
  const auth = await requireConsoleApi(request)
  if (!auth.ok) return auth.response

  const [site, releases] = await Promise.all([
    auth.payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true }),
    auth.isAdmin
      ? auth.payload.find({
          collection: 'landing-releases',
          depth: 0,
          pagination: false,
          sort: '-createdAt',
          overrideAccess: true,
        })
      : Promise.resolve({ docs: [] }),
  ])

  const products =
    Array.isArray(site.products) && site.products.length > 0
      ? site.products
      : demo && !site.catalogReady
        ? defaultProducts()
        : []

  return noStoreJson({
    homeStyle: site.homeStyle || 'classic',
    products,
    isAdmin: auth.isAdmin,
    releases: releases.docs.map((r) => ({
      id: Number(r.id),
      releaseKey: r.releaseKey,
      slug: r.slug,
      version: r.version,
      source: r.source || '',
      digest: r.digest,
      externalUrl: r.externalUrl || '',
      publishAt: r.publishAt || null,
      retired: Boolean(r.retired),
      createdAt: r.createdAt,
    })),
  })
}

async function handlePATCH(request: Request) {
  const auth = await requireConsoleApi(request)
  if (!auth.ok) return auth.response

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
  if (!body) return noStoreJson({ error: 'Invalid JSON body' }, 400)

  const data: Record<string, unknown> = {}
  if (body.homeStyle === 'classic' || body.homeStyle === 'tiles') data.homeStyle = body.homeStyle
  if (Array.isArray(body.products)) data.products = body.products
  if (!Object.keys(data).length) return noStoreJson({ error: 'Nothing to update' }, 400)

  try {
    const saved = await auth.payload.updateGlobal({
      slug: 'site-settings',
      depth: 0,
      overrideAccess: true,
      data: data as never,
    })
    return noStoreJson({ ok: true, homeStyle: saved.homeStyle, products: saved.products || [] })
  } catch (err) {
    return noStoreJson({ error: err instanceof Error ? err.message : 'Failed to save products' }, 400)
  }
}

export const PATCH=audited('products',handlePATCH)
