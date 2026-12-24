import type { CollectionConfig } from 'payload'

// Only the internal delivery service writes attempts. The Console returns a safe projection.
export const WebhookDeliveries: CollectionConfig = {
  slug: 'webhook-deliveries',
  admin: { hidden: true },
  lockDocuments: false,
  access: { read: () => false, create: () => false, update: () => false, delete: () => false },
  fields: [
    { name: 'hookId', type: 'number', required: true },
    { name: 'hookName', type: 'text', required: true },
    { name: 'channel', type: 'text', required: true },
    { name: 'targetDigest', type: 'text', required: true },
    { name: 'event', type: 'text', required: true, index: true },
    { name: 'snapshot', type: 'json', required: true },
    { name: 'state', type: 'text', required: true, index: true },
    { name: 'httpStatus', type: 'number' },
    { name: 'elapsedMs', type: 'number' },
    { name: 'responseText', type: 'textarea' },
    { name: 'failure', type: 'text' },
    // The unique constraint claims the parent before any network I/O.
    { name: 'retryOf', type: 'number', unique: true },
  ],
}
