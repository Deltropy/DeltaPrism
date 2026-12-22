import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'

export const UNLOCK_COOKIE = 'dp_post_unlock'
const UNLOCK_TTL_MS = 7 * 24 * 60 * 60 * 1000
const HASH_PREFIX = 'dp$scrypt$'

function secret() {
  return process.env.PAYLOAD_SECRET || 'deltaprism-fallback-secret'
}

export function hashPostPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const derived = scryptSync(password, salt, 32).toString('hex')
  return `${HASH_PREFIX}${salt}$${derived}`
}

export function isPasswordHash(value: unknown): value is string {
  return typeof value === 'string' && /^dp\$scrypt\$[a-f0-9]{32}\$[a-f0-9]{64}$/.test(value)
}

export function verifyPostPassword(password: string, storedHash: string | null | undefined): boolean {
  if (!password || !isPasswordHash(storedHash)) return false
  const [, , salt, expectedHex] = storedHash.split('$')
  if (!salt || !expectedHex) return false
  const derived = scryptSync(password, salt, 32)
  const expected = Buffer.from(expectedHex, 'hex')
  return derived.length === expected.length && timingSafeEqual(derived, expected)
}

function hashFingerprint(storedHash: string): string {
  return createHmac('sha256', secret()).update(`post-fp:${storedHash}`).digest('hex').slice(0, 16)
}

type UnlockPayload = {
  exp: number
  posts: Record<string, string>
}

function signPayload(encoded: string): string {
  return createHmac('sha256', secret()).update(`post-unlock:${encoded}`).digest('base64url')
}

export function parseUnlockCookie(raw: string | undefined): Record<string, string> {
  if (!raw) return {}
  const dot = raw.lastIndexOf('.')
  if (dot <= 0) return {}
  const encoded = raw.slice(0, dot)
  const sig = raw.slice(dot + 1)
  const expected = signPayload(encoded)
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    return {}
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as UnlockPayload
    if (!parsed || typeof parsed.exp !== 'number' || parsed.exp < Date.now() || !parsed.posts || typeof parsed.posts !== 'object') {
      return {}
    }
    return parsed.posts
  } catch {
    return {}
  }
}

export function hasUnlockedPost(rawCookie: string | undefined, slug: string, storedHash: string | null | undefined): boolean {
  if (!isPasswordHash(storedHash)) return false
  const entries = parseUnlockCookie(rawCookie)
  const token = entries[slug]
  if (typeof token !== 'string') return false
  const expected = hashFingerprint(storedHash)
  return token.length === expected.length && timingSafeEqual(Buffer.from(token), Buffer.from(expected))
}

export function buildUnlockCookie(rawCookie: string | undefined, slug: string, storedHash: string): string {
  const existing = parseUnlockCookie(rawCookie)
  const next: Record<string, string> = {}
  // Cap stored entries to keep cookie size small.
  const keys = Object.keys(existing).filter((k) => k !== slug).slice(-24)
  for (const k of keys) next[k] = existing[k]
  next[slug] = hashFingerprint(storedHash)
  const payload: UnlockPayload = { exp: Date.now() + UNLOCK_TTL_MS, posts: next }
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url')
  return `${encoded}.${signPayload(encoded)}`
}

class UnlockAttemptLimiter {
  private readonly hits = new Map<string, number[]>()
  private readonly windowMs = 5 * 60 * 1000
  private readonly maxAttempts = 10

  allow(key: string, now = Date.now()): boolean {
    if (this.hits.size > 4000) this.hits.clear()
    const recent = (this.hits.get(key) || []).filter((t) => now - t < this.windowMs)
    if (recent.length >= this.maxAttempts) {
      this.hits.set(key, recent)
      return false
    }
    recent.push(now)
    this.hits.set(key, recent)
    return true
  }
}

export const unlockLimiter = new UnlockAttemptLimiter()
