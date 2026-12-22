import { z } from 'zod'

const recordSchema = z.record(z.string(), z.unknown())

export const backupSchema = z.object({
  version: z.string().min(1).optional(),
  exportedAt: z.string().optional(),
  siteSettings: recordSchema.optional(),
  collections: z
    .object({
      posts: z.array(recordSchema).optional(),
      pages: z.array(recordSchema).optional(),
      studies: z.array(recordSchema).optional(),
      announcements: z.array(recordSchema).optional(),
      members: z.array(recordSchema).optional(),
      subscribers: z.array(recordSchema).optional(),
      webhooks: z.array(recordSchema).optional(),
      redirects: z.array(recordSchema).optional(),
      links: z.array(recordSchema).optional(),
      media: z.array(recordSchema).optional(),
    })
    .optional(),
})

export const importRequestSchema = z.object({
  strategy: z.enum(['skip', 'overwrite']).default('skip'),
  restoreSettings: z.boolean().default(true),
  backup: backupSchema,
})

export type BackupPayload = z.infer<typeof backupSchema>
export type ImportStrategy = 'skip' | 'overwrite'

const STRIP_KEYS = new Set([
  'id',
  'createdAt',
  'updatedAt',
  'registrationInviteCode',
  'notifySubscribers',
  'accessPassword',
  'salt',
  'hash',
  'resetPasswordToken',
  'resetPasswordExpiration',
])

export function sanitizeImportRecord(doc: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(doc)) {
    if (STRIP_KEYS.has(key) || value === undefined) continue
    out[key] = value
  }
  return out
}

export function pickLocalizedField(value: unknown, locale: 'en' | 'zh-CN'): unknown {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const map = value as Record<string, unknown>
    if ('en' in map || 'zh-CN' in map) {
      return map[locale] ?? map.en ?? map['zh-CN']
    }
  }
  return value
}
