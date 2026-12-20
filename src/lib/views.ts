import { createHash } from 'node:crypto'

const MAX_ENTRIES = 5000
const DEFAULT_WINDOW_MS = 30 * 60 * 1000 // 30 minutes per fingerprint + slug

export class ViewLimiter {
  private seen = new Map<string, number>()

  shouldCount(key: string, now = Date.now(), windowMs = DEFAULT_WINDOW_MS): boolean {
    const prev = this.seen.get(key)
    if (prev !== undefined && now - prev < windowMs) return false

    if (this.seen.size >= MAX_ENTRIES) {
      for (const [k, ts] of this.seen) {
        if (now - ts >= windowMs) this.seen.delete(k)
      }
      while (this.seen.size >= MAX_ENTRIES) {
        const oldest = this.seen.keys().next().value
        if (!oldest) break
        this.seen.delete(oldest)
      }
    }

    this.seen.set(key, now)
    return true
  }

  clear() {
    this.seen.clear()
  }
}

export const globalViewLimiter = new ViewLimiter()

export function viewFingerprint(kind: string, slug: string, ip: string, ua: string): string {
  return createHash('sha256').update(`${kind}:${slug}:${ip}:${ua}`).digest('hex').slice(0, 32)
}
