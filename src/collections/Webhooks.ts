import { admin } from '../lib/access'
import { validWebhookUrl } from '../lib/webhooks'
import type { CollectionConfig } from 'payload'

export const Webhooks: CollectionConfig = {
  slug: 'webhooks',
  labels: {
    singular: { zh: 'Webhook', en: 'Webhook' },
    plural: { zh: 'Webhooks', en: 'Webhooks' },
  },
  admin: {
    group: { zh: '设置', en: 'Settings' },
    components: { beforeListTable: ['/components/console/fields/bulk-actions#BulkActions'] },
    useAsTitle: 'name',
    defaultColumns: ['name', 'channel', 'active', 'updatedAt'],
    description: {
      zh: '在发布文章或首页通知时自动推送消息到外部通道。',
      en: 'Send notifications to external channels when posts or announcements are published.',
    },
  },
  access: { read: admin, create: admin, update: admin, delete: admin },
  fields: [
    {
      name: 'name',
      label: { zh: '名称', en: 'Name' },
      type: 'text',
      required: true,
    },
    {
      name: 'channel',
      label: { zh: '通道类型', en: 'Channel' },
      type: 'select',
      required: true,
      defaultValue: 'custom',
      options: [
        { label: 'Slack', value: 'slack' },
        { label: 'Discord', value: 'discord' },
        { label: { zh: '飞书 / Lark', en: 'Feishu / Lark' }, value: 'feishu' },
        { label: 'Telegram', value: 'telegram' },
        { label: { zh: '自定义 JSON', en: 'Custom JSON' }, value: 'custom' },
      ],
    },
    {
      name: 'url',
      label: { zh: '回调地址', en: 'Endpoint URL' },
      type: 'text',
      required: true,
      validate: (value: string | null | undefined) => !!value && validWebhookUrl(value) || '请输入 HTTPS 地址；本机调试可用 http://localhost',
    },
    {
      name: 'active',
      label: { zh: '启用', en: 'Active' },
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'events',
      label: { zh: '触发事件', en: 'Events' },
      type: 'select',
      hasMany: true,
      defaultValue: ['post.published'],
      options: [
        { label: { zh: '文章发布', en: 'Post Published' }, value: 'post.published' },
        { label: { zh: '通知发布', en: 'Announcement Published' }, value: 'announcement.published' },
      ],
    },
  ],
}
