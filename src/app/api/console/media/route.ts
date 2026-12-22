import { requireConsoleApi, noStoreJson } from '@/lib/console-auth'

export async function GET(request: Request) {
  const auth = await requireConsoleApi(request)
  if (!auth.ok) return auth.response

  const url = new URL(request.url)
  const q = (url.searchParams.get('q') || '').trim().toLowerCase()
  const { docs } = await auth.payload.find({
    collection: 'media',
    depth: 0,
    pagination: false,
    sort: '-createdAt',
    overrideAccess: true,
  })

  const items = docs
    .map((m) => ({
      id: Number(m.id),
      filename: m.filename || '',
      alt: m.alt || '',
      mimeType: m.mimeType || '',
      filesize: m.filesize || 0,
      url: m.url || '',
      createdAt: m.createdAt,
    }))
    .filter((item) => !q || `${item.filename} ${item.alt} ${item.mimeType}`.toLowerCase().includes(q))

  return noStoreJson({ docs: items })
}

export async function DELETE(request: Request) {
  const auth = await requireConsoleApi(request)
  if (!auth.ok) return auth.response
  const body = (await request.json().catch(() => null)) as { id?: number } | null
  if (!body || typeof body.id !== 'number') return noStoreJson({ error: 'Invalid id' }, 400)
  await auth.payload.delete({ collection: 'media', id: body.id, overrideAccess: true })
  return noStoreJson({ ok: true })
}
