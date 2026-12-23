import { topics } from '../lib/subscription-preferences'
import { staff } from '../lib/access'
import type { CollectionConfig } from 'payload'

export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  labels: {
    singular: { zh: '订阅者', en: 'Subscriber' },
    plural: { zh: '订阅列表', en: 'Subscribers' },
  },
  admin: {
    group: { zh: '组织', en: 'Organization' },
    components: { beforeListTable: ['/components/console/fields/manual-mail#ManualMail', '/components/console/fields/bulk-actions#BulkActions'] },
    useAsTitle: 'email',
    defaultColumns: ['email', 'locale', 'active', 'requested', 'createdAt'],
    description: {
      zh: '通过站点表单提交的订阅邮箱。重复提交不会重复发信。',
      en: 'Email subscribers from the site form. Duplicate sign-ups do not resend emails.',
    },
  },
  access: {
    read: staff,
    create: staff,
    update: staff,
    delete: staff,
  },
  hooks: {
    beforeValidate: [({ data }) => {
      if (data && typeof data.email === 'string') {
        data.email = data.email.trim().toLowerCase()
      }
      return data
    }],
  },
  fields: [
    { name: 'token', type: 'text', hidden: true, index: true, access: { read: () => false } },
    { name: 'requested', type: 'date', label: { zh: '提交时间', en: 'Subscribed At' }, admin: { readOnly: true } },
    {
      name: 'email',
      label: { zh: '邮箱', en: 'Email' },
      type: 'email',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'locale',
      label: { zh: '语言', en: 'Locale' },
      type: 'text',
      defaultValue: 'en',
    },
    ...topics.map(({field, labels}) => ({
      name: field, type: 'checkbox' as const, defaultValue: true,
      label: { zh: '接收' + labels['zh-CN'] + '资讯', en: 'Receive ' + labels.en + ' updates' },
    })),
    {
      name: 'featuredOnly', type: 'checkbox', defaultValue: false,
      label: { zh: '仅接收置顶文章', en: 'Featured posts only' },
    },
    {
      name: 'active',
      label: { zh: '已启用', en: 'Active' },
      type: 'checkbox',
      defaultValue: false,
    },
  ],
}
