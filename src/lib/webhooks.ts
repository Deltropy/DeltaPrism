import { createHash } from 'node:crypto'
import { z } from 'zod'
import type { Webhook } from '../payload-types'
import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'
import type { Payload } from 'payload'
import { dispatchWebhook, type PushPayload } from './push'

const PRIVATE_V4 = /^(?:0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(?:1[6-9]|2\d|3[0-1])\.)/

export function validWebhookUrl(value?: string | null) {
  if (!value) return false
  try {
    const url = new URL(value)
    if (url.username || url.password || url.hash) return false
    const host = url.hostname.replace(/^\[|\]$/g, '').toLowerCase()
    const local = host === 'localhost' || host === '127.0.0.1' || host === '::1'
    if (local) return url.protocol === 'http:' || url.protocol === 'https:'
    return url.protocol === 'https:' && !isPrivateAddress(host)
  } catch {
    return false
  }
}

export function isPrivateAddress(host: string) {
  const value = host.replace(/^\[|\]$/g, '').toLowerCase()
  if (value === 'localhost' || value.endsWith('.localhost') || value === '::1') return true
  if (value.startsWith('fe80:') || value.startsWith('fc') || value.startsWith('fd')) return true
  if (PRIVATE_V4.test(value) || value === '::' || value.startsWith('::ffff:')) {
    const mapped = value.startsWith('::ffff:') ? value.slice(7) : value
    return mapped === value ? PRIVATE_V4.test(value) || value === '::' : PRIVATE_V4.test(mapped) || mapped === '127.0.0.1'
  }
  return false
}

export async function publicWebhookUrl(value: string) {
  if (!validWebhookUrl(value)) return false
  const host = new URL(value).hostname.replace(/^\[|\]$/g, '')
  if (host === 'localhost' || host === '127.0.0.1' || host === '::1') return true
  if (isIP(host)) return !isPrivateAddress(host)
  try {
    const records = await lookup(host, { all: true })
    return records.length > 0 && records.every(record => !isPrivateAddress(record.address))
  } catch {
    return false
  }
}

export async function notifyWebhooks(payload: Payload, event: PushPayload) {
  try {
    const { docs } = await payload.find({
      collection: 'webhooks', pagination: false, depth: 0,
      where: { and: [{ active: { equals: true } }, { events: { contains: event.event } }] },
    })
    await Promise.all(docs.map(doc => deliver(payload, doc, event)))
  } catch {
    payload.logger.error('Webhook delivery unavailable.')
  }
}

const collection = 'webhook-deliveries'
const digest = (hook: Webhook) => createHash('sha256').update(hook.channel + ':' + hook.url).digest('hex')
const snapshot = z.object({
  event: z.enum(['post.published','announcement.published']),
  title: z.string(), summary: z.string(), url: z.string(), publishedAt: z.string(),
})

async function deliver(payload: Payload, hook: Webhook, event: PushPayload, retryOf?: number) {
  const start = performance.now()
  const attempt = await payload.create({
    collection, data: {
      hookId: hook.id, hookName: hook.name, channel: hook.channel, targetDigest: digest(hook),
      event: event.event, snapshot: {...event}, state: 'pending', retryOf,
    },
  }).catch(async error => {
    if (retryOf) {
      const existing = await payload.count({collection, where:{retryOf:{equals:retryOf}}})
      if (existing.totalDocs) return null
      throw error
    }
    // A missing migration must not suppress existing publication notifications.
    payload.logger.error('Webhook log unavailable for ' + hook.id)
    return undefined
  })
  if (attempt === null) return null
  const result = await publicWebhookUrl(hook.url)
    ? await dispatchWebhook(hook, event)
    : {ok:false, status:0, response:'', failure:'address'}
  if (!result.ok) payload.logger.error('Webhook delivery failed for ' + hook.id)
  if (attempt) await payload.update({
    collection, id: attempt.id, data: {
      state: result.ok ? 'success' : 'failed', elapsedMs: Math.round(performance.now()-start),
      httpStatus: result.status || null, responseText: result.response, failure: result.failure,
    },
  })
  return result.ok
}

export async function replayWebhook(payload: Payload, id: number) {
  const log = await payload.findByID({ collection, id, disableErrors:true })
  if (!log || log.state !== 'failed') return 'unavailable'
  const hook = await payload.findByID({collection:'webhooks', id:log.hookId, disableErrors:true})
  const parsed = snapshot.safeParse(log.snapshot)
  if (!parsed.success || !hook?.active || !hook.events?.includes(parsed.data.event) ||
    digest(hook) !== log.targetDigest) return 'changed'
  const ok = await deliver(payload, hook, parsed.data, id)
  return ok === null ? 'duplicate' : ok ? 'success' : 'failed'
}
