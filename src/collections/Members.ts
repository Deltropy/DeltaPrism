import { APIError } from 'payload'
import { admin, isStaffUser, listedOrStaff } from '../lib/access'
import type { CollectionConfig } from 'payload'

const accountIdOf = (value: unknown): number | null => {
  if (typeof value === 'number') return value
  if (typeof value === 'string' && /^\d+$/.test(value)) return Number(value)
  if (value && typeof value === 'object' && 'id' in value) {
    const id = (value as { id?: unknown }).id
    return typeof id === 'number' ? id : null
  }
  return null
}

export const Members: CollectionConfig = {
  slug: 'members',
  labels: {
    singular: { zh: '成员', en: 'Member' },
    plural: { zh: '成员', en: 'Members' },
  },
  admin: {
    group: { zh: '组织', en: 'Organization' },
    components: { beforeListTable: ['/components/console/fields/bulk-actions#BulkActions'] },
    useAsTitle: 'name',
    defaultColumns: ['name', 'position', 'account', 'listed', 'priority'],
    description: {
      zh: '每位成员对应一个后台账号（1:1 绑定）。',
      en: 'Each member profile links 1:1 to a user account.',
    },
  },
  access: { read: listedOrStaff, create: admin, update: admin, delete: admin },
  hooks: {
    beforeValidate: [async ({ data, req, operation }) => {
      if (operation !== 'create' || !data || data.name) return data
      const accountId = accountIdOf(data.account)
      if (!accountId) return data
      try {
        const user = await req.payload.findByID({ collection: 'users', id: accountId, depth: 0, overrideAccess: true, req })
        if (typeof user.name === 'string' && user.name.trim()) data.name = user.name.trim()
        else if (typeof user.email === 'string') data.name = user.email.split('@')[0]
      } catch {
        // The beforeChange hook reports a missing account with a validation error.
      }
      return data
    }],
    beforeChange: [async ({ data, req, originalDoc }) => {
      if (!data?.account) return data
      const accountId = accountIdOf(data.account)
      if (!accountId) throw new APIError('请选择已存在的后台账号。', 400)
      try {
        await req.payload.findByID({ collection: 'users', id: accountId, depth: 0, overrideAccess: true, req })
      } catch {
        throw new APIError('请选择已存在的后台账号。', 400)
      }
      const duplicate = await req.payload.find({
        collection: 'members',
        depth: 0,
        limit: 1,
        overrideAccess: true,
        req,
        where: originalDoc?.id
          ? { and: [{ account: { equals: accountId } }, { id: { not_equals: originalDoc.id } }] }
          : { account: { equals: accountId } },
      })
      if (duplicate.totalDocs > 0) {
        throw new APIError('该账号已绑定成员资料，一个账号只能对应一位成员。', 400)
      }
      return data
    }],
  },
  fields: [
    {
      name: 'account',
      type: 'relationship',
      relationTo: 'users',
      required: true,
      unique: true,
      index: true,
      label: { zh: '关联账号', en: 'Account' },
      access: { read: ({ req }) => isStaffUser(req.user) },
      admin: {
        description: {
          zh: '每个账号仅可绑定一位成员。',
          en: 'One account can link to only one member profile.',
        },
      },
    },
    { name: 'name', type: 'text', label: { zh: '姓名', en: 'Name' }, required: true },
    { name: 'position', type: 'text', label: { zh: '角色 / 方向', en: 'Role / Focus' } },
    { name: 'avatar', type: 'upload', relationTo: 'media', filterOptions: { mimeType: { like: 'image/' } }, label: { zh: '头像', en: 'Avatar' } },
    { name: 'bio', type: 'textarea', label: { zh: '简介', en: 'Bio' } },
    {
      name: 'website',
      type: 'text',
      label: { zh: '个人主页', en: 'Website' },
      validate: (value: string | null | undefined) => !value || /^https?:\/\/[^\s]+$/.test(value) || '请输入 HTTP 或 HTTPS 地址',
    },
    {
      name: 'listed',
      type: 'checkbox',
      label: { zh: '公开展示', en: 'Show on Members Page' },
      defaultValue: true,
      admin: {
        description: {
          zh: '关闭后不在成员页列出，但仍可用于文章署名。',
          en: 'Hidden from the directory when unchecked, while still selectable as a post author.',
        },
      },
    },
    { name: 'priority', type: 'number', label: { zh: '排序（越小越靠前）', en: 'Order (lowest first)' }, defaultValue: 0 },
  ],
}
