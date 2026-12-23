import { announcementHref, visibleAnnouncements } from '../lib/announcements'
import { syncAnnouncementNotice } from '../lib/announce'
import { isStaffUser, staff } from '../lib/access'
import type { CollectionConfig } from 'payload'

export const Announcements: CollectionConfig = {
  slug: 'announcements',
  labels: {
    singular: { zh: '通知', en: 'Announcement' },
    plural: { zh: '通知', en: 'Announcements' },
  },
  admin: {
    group: { zh: '内容', en: 'Content' },
    components: { beforeListTable: ['/components/console/fields/bulk-actions#BulkActions'] },
    useAsTitle: 'title',
    preview: () => '/',
    description: {
      zh: '启用后显示在首页顶部。留空发布日期立即展示，填写未来日期则定时展示。',
      en: 'Shown on the homepage when active. Leave the publish date blank to show immediately, or schedule a future time.',
    },
    defaultColumns: ['title', 'active', 'publishedAt'],
  },
  access: {
    read: ({ req }) => isStaffUser(req.user) ? true : visibleAnnouncements(),
    create: staff,
    update: staff,
    delete: staff,
  },
  hooks: {
    afterChange: [async ({ doc, req, context }) => {
      if (context.seed || context.announce) return
      await syncAnnouncementNotice(req.payload, doc, req)
    }],
  },
  fields: [
    {
      name: 'title',
      label: { zh: '标题', en: 'Title' },
      type: 'text',
      required: true,
      localized: true,
    },
    {
      name: 'href',
      label: { zh: '跳转链接', en: 'Link' },
      type: 'text',
      validate: (value: string | null | undefined) => !value || !!announcementHref(value) || '请输入站内路径或 HTTP/HTTPS 链接',
    },
    {
      name: 'active',
      label: { zh: '启用', en: 'Active' },
      type: 'checkbox',
      defaultValue: true,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'publishedAt',
      label: { zh: '展示时间', en: 'Publish At' },
      type: 'date',
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'notifiedAt',
      label: { zh: 'Webhook 推送时间', en: 'Webhook Sent At' },
      type: 'date',
      admin: {
        readOnly: true,
        position: 'sidebar',
        description: {
          zh: '首次对外展示并触发 Webhook 的时间。',
          en: 'Recorded when the webhook notification was sent.',
        },
      },
      access: { update: () => false },
    },
  ],
}
