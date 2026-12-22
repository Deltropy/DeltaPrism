import { describe, expect, it } from 'vitest'
import type { Payload } from 'payload'
import { createMcpServer } from '@/lib/mcp/tools'

describe('createMcpServer', () => {
  it('registers core and extended CMS tools', () => {
    const mockPayload = { config: { globals: [] } } as unknown as Payload
    const server = createMcpServer(mockPayload) as unknown as {
      _registeredTools?: Record<string, unknown>
    }
    const tools = Object.keys(server._registeredTools || {})
    expect(tools).toEqual(
      expect.arrayContaining([
        'posts_list',
        'posts_get',
        'posts_create',
        'posts_update',
        'posts_delete',
        'products_get',
        'products_apply',
        'landing_versions','landing_upload','landing_preview','landing_release',
        'site_settings_get',
        'site_settings_update',
        'mail_settings_get',
        'mail_settings_update',
        'site_stats',
        'pages_list',
        'pages_get',
        'pages_create',
        'pages_update',
        'pages_delete',
        'announcements_list',
        'announcements_create',
        'announcements_update',
        'announcements_delete',
        'members_list',
        'members_update',
        'users_list',
        'users_approve',
        'subscribers_list',
        'subscribers_delete',
        'media_list',
        'media_delete',
        'webhooks_list',
        'webhooks_create',
        'webhooks_update',
        'webhooks_delete',
        'posts_bulk_update',
        'posts_bulk_delete',
        'collection_bulk_action',
        'redirects_list',
        'redirects_create',
        'redirects_delete',
        'studies_list',
        'studies_get',
        'studies_create',
        'studies_update',
        'studies_delete',
        'moments_list',
        'moments_create',
        'moments_update',
        'moments_delete',
        'links_list',
        'links_create',
        'links_delete',
      ]),
    )
    expect(tools.length).toBe(55)
  })
})
