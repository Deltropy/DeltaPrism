import type { CollectionConfig } from 'payload'
import { isStaffUser, staff } from '../lib/access'

export const Links: CollectionConfig = {
  slug: 'links',
  labels: {
    singular: { zh: '友情链接', en: 'Link' },
    plural: { zh: '友情链接', en: 'Links' },
  },
  admin: {
    group: { zh: '组织', en: 'Organization' },
    components: { beforeListTable: ['/components/console/fields/bulk-actions#BulkActions'] },
    useAsTitle: 'name',
    defaultColumns: ['name', 'url', 'group', 'active', 'order'],
    description: {
      zh: '管理合作伙伴与友情链接，支持分组与排序。',
      en: 'Manage partner and friend links with grouping and sort order.',
    },
  },
  access: {
    read: ({ req }) => (isStaffUser(req.user) ? true : { active: { equals: true } }),
    create: staff,
    update: staff,
    delete: staff,
  },
  fields: [
    { name: 'name', label: { zh: '名称', en: 'Name' }, type: 'text', required: true },
    {
      name: 'url',
      label: { zh: '链接地址', en: 'URL' },
      type: 'text',
      required: true,
      validate: (value: string | null | undefined) =>
        (!!value && /^https?:\/\/[^\s]+$/.test(value.trim())) || '请输入 HTTP 或 HTTPS 地址',
    },
    { name: 'description', label: { zh: '简介', en: 'Description' }, type: 'textarea', localized: true },
    {
      name: 'logo',
      label: { zh: '图标 / Logo', en: 'Logo' },
      type: 'upload',
      relationTo: 'media',
      filterOptions: { mimeType: { like: 'image/' } },
    },
    { name: 'group', label: { zh: '分组', en: 'Group' }, type: 'text', defaultValue: 'Friends', admin: { position: 'sidebar' } },
    { name: 'order', label: { zh: '排序（越小越靠前）', en: 'Order' }, type: 'number', defaultValue: 0, admin: { position: 'sidebar' } },
    { name: 'active', label: { zh: '启用', en: 'Active' }, type: 'checkbox', defaultValue: true, admin: { position: 'sidebar' } },
  ],
}
