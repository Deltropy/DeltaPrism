import type { CollectionConfig } from 'payload'
import { admin, staff } from '../lib/access'

export function normalizeRedirectFrom(value: string): string {
  const trimmed = value.trim()
  if (!trimmed) return ''
  const withSlash = trimmed.startsWith('/') ? trimmed : '/' + trimmed
  return withSlash.length > 1 ? withSlash.replace(/\/+$/, '') : withSlash
}

export function validRedirectTarget(value: string): boolean {
  const v = value.trim()
  return /^(\/(?!\/)|https?:\/\/)[^\s\\]+$/.test(v)
}

export const Redirects: CollectionConfig = {
  slug: 'redirects',
  labels: {
    singular: { zh: '重定向', en: 'Redirect' },
    plural: { zh: '重定向规则', en: 'Redirects' },
  },
  admin: {
    group: { zh: '设置', en: 'Settings' },
    components: { beforeListTable: ['/components/console/fields/bulk-actions#BulkActions'] },
    useAsTitle: 'from',
    defaultColumns: ['from', 'to', 'code', 'active', 'updatedAt'],
    description: {
      zh: '将旧路径或短链接自动跳转到目标地址（仅匹配未命中现有页面的路径）。',
      en: 'Redirect legacy paths or short links to a new destination (applies to unmatched routes).',
    },
  },
  access: {
    read: staff,
    create: admin,
    update: admin,
    delete: admin,
  },
  hooks: {
    beforeValidate: [({ data }) => {
      if (data && typeof data.from === 'string') {
        data.from = normalizeRedirectFrom(data.from)
      }
      if (data && typeof data.to === 'string') {
        data.to = data.to.trim()
      }
      return data
    }],
  },
  fields: [
    {
      name: 'from',
      label: { zh: '源路径', en: 'From Path' },
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: {
        placeholder: '/old-post',
        description: {
          zh: '以 / 开头的站内路径，如 /old-blog。',
          en: 'Site path starting with /, e.g. /old-blog.',
        },
      },
      validate: (value: string | null | undefined) => {
        if (!value?.trim()) return '请输入源路径'
        const normalized = normalizeRedirectFrom(value)
        if (!/^\/[^\s\\]*$/.test(normalized) || normalized === '/' || normalized.startsWith('/admin') || normalized.startsWith('/console') || normalized.startsWith('/api')) {
          return '请输入以 / 开头且非首页、/admin、/console、/api 的路径'
        }
        return true
      },
    },
    {
      name: 'to',
      label: { zh: '目标地址', en: 'Target URL' },
      type: 'text',
      required: true,
      admin: {
        placeholder: '/news/new-slug',
      },
      validate: (value: string | null | undefined) =>
        (!!value && validRedirectTarget(value)) || '请输入站内路径或 HTTP/HTTPS 地址',
    },
    {
      name: 'code',
      label: { zh: '状态码', en: 'Status Code' },
      type: 'select',
      defaultValue: '308',
      required: true,
      admin: { position: 'sidebar' },
      options: [
        { label: { zh: '308 永久重定向', en: '308 Permanent' }, value: '308' },
        { label: { zh: '301 永久移动', en: '301 Moved Permanently' }, value: '301' },
        { label: { zh: '307 临时重定向', en: '307 Temporary' }, value: '307' },
        { label: { zh: '302 临时跳转', en: '302 Found' }, value: '302' },
      ],
    },
    {
      name: 'active',
      label: { zh: '启用', en: 'Active' },
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'note',
      label: { zh: '备注', en: 'Note' },
      type: 'text',
      maxLength: 200,
    },
  ],
}
