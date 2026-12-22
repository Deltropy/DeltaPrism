import { preferenceKey, preferencesUrl } from '@/lib/subscription-link'
import { preferenceFields, readPreferences } from '@/lib/subscription-preferences'
import { createHash } from 'node:crypto'
import { getPayload } from 'payload'
import config from '@payload-config'
import { mailer, removal } from '@/lib/mailer'
import { siteUrl } from '@/lib/preset'
import { emailBrand, welcomeSubscriptionEmail } from '@/lib/email-template'

const digest = (token:string) => createHash('sha256').update(token).digest('hex')
const failure = (error:string,status:number) => Response.json({error},{status})

export async function POST(request:Request) {
  const body = await request.json().catch(()=>null)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) return failure('invalid',400)
  const preferences = preferenceFields(body, true)
  if (!preferences) return failure('preferences', 400)
  const { locale } = preferences
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('build:build@')) return failure('disabled',503)
  try {
    const client = await getPayload({config})
    const send = await mailer(client)
    if (!send) return failure('disabled',503)
    const { docs: [existing] } = await client.find({
      collection: 'subscribers',
      where: { email: { equals: email } },
      limit: 1,
      overrideAccess: true,
    })
    if (existing?.active) return failure('already_subscribed', 409)
    const collection = 'subscribers'
    const data = {email,...preferences,active:true,token:null,requested:new Date().toISOString()}
    const subscriber = existing
      ? await client.update({collection,id:existing.id,data})
      : await client.create({collection,data})
    const settings = await client.findGlobal({slug:'site-settings',depth:0})
    const base = siteUrl(settings)
    const zh = locale.startsWith('zh')
    const stop = base+'/api/subscribe?id='+subscriber.id+'&remove='+removal(subscriber.id,email)
    try {
      await send(email,welcomeSubscriptionEmail(emailBrand(settings,base),{
        locale: zh ? 'zh' : 'en',
        url: base,
        preferencesUrl: preferencesUrl(base, subscriber),
        unsubscribeLabel: zh ? '退订' : 'Unsubscribe',
        unsubscribeUrl: stop,
      }))
    } catch {
      client.logger.error('Welcome email delivery failed for subscriber '+subscriber.id)
    }
    return Response.json({
      ok: true,
      key: preferenceKey(subscriber),
      preferences: readPreferences(subscriber),
    })
  } catch {
    return failure('delivery',503)
  }
}

export async function GET(request:Request) {
  const query = new URL(request.url).searchParams
  const token = query.get('token')
  const rawId = query.get('id')
  const id = rawId !== null && /^\d+$/.test(rawId) ? Number(rawId) : NaN
  const invalid = new Response('链接无效或已过期 / Invalid or expired link',{status:400})
  if (!token && !(Number.isInteger(id) && id > 0)) return invalid
  const client = await getPayload({config})
  const collection = 'subscribers'
  const {docs:[sub]} = await client.find({collection,limit:1,
    where:token ? {token:{equals:digest(token)}} : {id:{equals:id}}})
  if (!sub) return invalid
  if (token) {
    if (!sub.requested || Date.now()-Date.parse(sub.requested)>86400000) return invalid
  } else if (query.get('remove') !== removal(id,sub.email)) return invalid
  await client.update({collection,id:sub.id,data:{active:!!token,token:null,requested:null}})
  return new Response(token ? '订阅成功 / Subscription confirmed' : '已退订 / Unsubscribed')
}
