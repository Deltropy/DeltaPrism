import { preferencesUrl } from './subscription-link'
import { wantsPost } from './subscription-preferences'
import { isPostLive } from './posts-visibility'
import { createTransport } from 'nodemailer'
import { createHmac } from 'node:crypto'
import type { Payload, PayloadRequest, CollectionAfterChangeHook } from 'payload'
import { unseal } from './vault/git'
import { announcementTitle } from './announcements'
import { siteUrl } from './preset'
import { emailBrand, newsletterEmail, type RenderedEmail } from './email-template'

export type MailMessage = RenderedEmail

export function senderField(address: string, name?: string | null) {
  const display = typeof name === 'string' ? name.trim() : ''
  return display ? { name: display, address } : address
}

export async function mailer(client: Payload, publication = false, requireEnabled = true, req?: PayloadRequest) {
  const m = await client.findGlobal({slug:'mail-settings',showHiddenFields:true,req})
  const reason = requireEnabled && !m.enabled ? 'email disabled'
    : publication && !m.notify ? 'post notifications disabled'
    : !m.host || !m.sender || !m.port ? 'incomplete SMTP configuration' : null
  if (reason) {
    if (publication) client.logger.warn('Newsletter skipped: ' + reason)
    return
  }
  const binding = [m.host,m.port,m.username,m.secure].join('|')
  const transport = createTransport({
    host:m.host!, port:m.port!, secure:!!m.secure, requireTLS:true,
    auth:m.username ? {user:m.username,pass:unseal(m.credential || '',0,'smtp:'+binding)} : undefined,
    connectionTimeout:10000, greetingTimeout:10000, socketTimeout:20000,
  })
  return (to:string,message:MailMessage) => transport.sendMail({
    from:senderField(m.sender!,m.senderName),
    to,
    subject:message.subject,
    text:message.text,
    html:message.html,
  })
}

export function removal(id:number,email:string) {
  return createHmac('sha256',process.env.PAYLOAD_SECRET!).update('unsubscribe:'+id+':'+email).digest('hex')
}

function translation(field: unknown, locale: string) {
  if (typeof field === 'string') return field.trim()
  if (!field || typeof field !== 'object') return ''
  const entries = Object.entries(field).filter(([, value]) => typeof value === 'string' && value.trim())
  return announcementTitle(Object.fromEntries(entries), locale)
}

export const announce: CollectionAfterChangeHook = async ({ doc, previousDoc, req, context }) => {
  if (!context.sendNewsletter || !isPostLive(doc) || previousDoc?._status === 'published' || context.seed) return
  const { payload } = req
  let stage = 'SMTP configuration'
  try {
    const send = await mailer(payload, true, true, req)
    if (!send) return
    stage = 'publication lookup'
    // The hook result can be projected or localized to an empty translation.
    // Read the saved translations inside the publishing transaction.
    const post = await payload.findByID({
      collection: 'posts', id: doc.id, req, locale: 'all', draft: false, depth: 0,
      select: { slug: true, title: true, excerpt: true, category: true, featured: true },
    })
    const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0, req })
    const base = siteUrl(settings)
    const brand = emailBrand(settings, base)
    const url = base + '/news/' + encodeURIComponent(post.slug)
    stage = 'subscriber lookup'
    const { docs } = await payload.find({
      collection: 'subscribers', pagination: false, depth: 0, req, where: { active: { equals: true } },
    })
    let accepted = 0
    const recipients = docs.filter(sub => wantsPost(sub, post))
    for (const sub of recipients) {
      const { id, email, locale } = sub
      const language = locale || 'en'
      const zh = language.startsWith('zh')
      try {
        const message = newsletterEmail(brand, {
          locale: zh ? 'zh' : 'en',
          title: translation(post.title, language) || post.slug,
          excerpt: translation(post.excerpt, language),
          url,
          preferencesUrl: preferencesUrl(base, sub),
          unsubscribeLabel: zh ? '退订' : 'Unsubscribe',
          unsubscribeUrl: base + '/api/subscribe?id=' + id + '&remove=' + removal(id, email),
        })
        await send(email, message)
        accepted++
      } catch (error) {
        const smtp = error as { code?: string; responseCode?: number }
        payload.logger.error({
          postId: doc.id, subscriberId: id, code: smtp?.code, responseCode: smtp?.responseCode,
        }, 'Newsletter delivery failed')
      }
    }
    payload.logger.info({ postId: doc.id, active: docs.length, matched: recipients.length, accepted }, 'Newsletter delivery complete')
  } catch {
    payload.logger.error({ postId: doc.id, stage }, 'Newsletter unavailable')
  }
}
