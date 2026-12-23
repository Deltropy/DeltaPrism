import type { CollectionConfig, Where } from 'payload'
import { isStaffUser, staff } from '../lib/access'

export const Moments: CollectionConfig = {
  slug: 'moments',
  lockDocuments: false,
  labels: {
    singular: { zh: '动态瞬间', en: 'Moment' },
    plural: { zh: '动态瞬间', en: 'Moments' },
  },
  admin: {
    group: { zh: '内容', en: 'Content' },
    components: { beforeListTable: ['/components/console/fields/bulk-actions#BulkActions'] },
    useAsTitle: 'content',
    defaultColumns: ['content', 'published', 'pinned', 'publishedAt'],
    description: {
      zh: '类似研发日志与微博的轻量短动态，发布后自动展示于 /moments 与 /moments/rss.xml。',
      en: 'Short-form updates, release notes, and quick thoughts published at /moments and /moments/rss.xml.',
    },
  },
  access: {
    read: ({ req }) => {
      if (isStaffUser(req.user)) return true
      const query: Where = {
        and: [
          { published: { equals: true } },
          { publishedAt: { less_than_equal: new Date().toISOString() } },
        ],
      }
      return query
    },
    create: staff,
    update: staff,
    delete: staff,
  },
  fields: [
    {
      name: 'content',
      label: { zh: '动态正文（支持 Markdown）', en: 'Content (Markdown supported)' },
      type: 'textarea',
      localized: true,
      required: true,
      maxLength: 4000,
    },
    {
      name: 'tags',
      label: { zh: '标签', en: 'Tags' },
      type: 'text',
      hasMany: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'media',
      label: { zh: '附带图片', en: 'Attached Images' },
      type: 'upload',
      relationTo: 'media',
      hasMany: true,
    },
    {
      name: 'authors',
      label: { zh: '发布成员', en: 'Authors' },
      type: 'relationship',
      relationTo: 'members',
      hasMany: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'author',
      label: { zh: '署名（无关联成员时使用）', en: 'Fallback Byline' },
      type: 'text',
      maxLength: 120,
      admin: { position: 'sidebar' },
    },
    {
      name: 'pinned',
      label: { zh: '置顶展示', en: 'Pinned' },
      type: 'checkbox',
      defaultValue: false,
      admin: { position: 'sidebar' },
    },
    {
      name: 'published',
      label: { zh: '公开发布', en: 'Published' },
      type: 'checkbox',
      defaultValue: true,
      admin: { position: 'sidebar' },
    },
    {
      name: 'publishedAt',
      label: { zh: '发布时间', en: 'Published At' },
      type: 'date',
      defaultValue: () => new Date().toISOString(),
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
    },
  ],
}
