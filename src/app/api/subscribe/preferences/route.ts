import { getPayload } from 'payload'
import config from '@payload-config'
import { validPreferenceKey } from '@/lib/subscription-link'
import { preferenceFields, readPreferences } from '@/lib/subscription-preferences'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const match = typeof body?.key === 'string' && /^(\d+)\.([a-f0-9]{64})$/.exec(body.key)
  const invalid = () => Response.json({ error: 'invalid' }, {status: 403})
  if (!match || !Number.isSafeInteger(Number(match[1])) || !process.env.DATABASE_URL || process.env.DATABASE_URL.includes('build:build@')) return invalid()
  const client = await getPayload({config})
  const sub = await client.findByID({ collection:'subscribers', id:Number(match[1]), depth:0, disableErrors:true })
  if (!sub?.active || !validPreferenceKey(sub, match[2])) return invalid()
  if (body.preferences === undefined) return Response.json(readPreferences(sub))
  const data = body.preferences && preferenceFields(body.preferences)
  if (!data) return Response.json({error:'preferences'}, {status:400})
  const saved = await client.update({ collection:'subscribers', id:sub.id, data })
  return Response.json(readPreferences(saved))
}
