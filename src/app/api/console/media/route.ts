import { audited } from '@/lib/security/request'
import { scanMedia } from '@/lib/media/references'
import { APIError } from 'payload'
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

  const references=url.searchParams.get('scan')==='1'?await scanMedia(auth.payload,docs):null
  const items = docs
    .map((m) => ({
      id: Number(m.id),
      directory:m.directory || '',
      variants:[m.sizes?.webp,m.sizes?.avif].flatMap(size=>size?.url?[{
        url:size.url,format:size.mimeType?.split('/')[1] || '',bytes:size.filesize || 0,
      }]:[]),
      references:references?[...(references.get(m.id) || [])]:null,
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

async function handleDELETE(request: Request) {
  const auth = await requireConsoleApi(request)
  if (!auth.ok) return auth.response
  const body = (await request.json().catch(() => null)) as { id?: number } | null
  if (!body || typeof body.id !== 'number') return noStoreJson({ error: 'Invalid id' }, 400)
  try{
    await auth.payload.delete({ collection: 'media', id: body.id, overrideAccess: true })
    return noStoreJson({ ok: true })
  }catch(error){
    if(error instanceof APIError && error.status===409)return noStoreJson({error:error.message},409)
    throw error
  }
}

export const DELETE=audited('media',handleDELETE)
