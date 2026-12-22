import { createHmac, timingSafeEqual } from 'node:crypto'
import type { Subscriber } from '@/payload-types'

type Identity = Pick<Subscriber, 'id' | 'email' | 'requested'>

function signature(sub: Identity) {
  return createHmac('sha256', process.env.PAYLOAD_SECRET!)
    .update(JSON.stringify(['manage-subscription', sub.id, sub.email, sub.requested || null])).digest('hex')
}

export function preferenceKey(sub: Identity) {
  return sub.id + '.' + signature(sub)
}

export function preferencesUrl(base: string, sub: Identity) {
  return base + '/subscription#' + preferenceKey(sub)
}

export function validPreferenceKey(sub: Identity, key: string) {
  return /^[a-f0-9]{64}$/.test(key) && timingSafeEqual(Buffer.from(key), Buffer.from(signature(sub)))
}
