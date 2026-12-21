import { announce } from '../lib/mailer'
import { notifyWebhooks } from '../lib/webhooks'
import { siteUrl } from '../lib/preset'
import { isStaffUser, staff } from '../lib/access'
import { estimateReadingMinutes } from '../lib/reading-time'
import { isPostLive, visiblePosts } from '../lib/posts-visibility'
import type { CollectionAfterChangeHook, CollectionConfig } from 'payload'

const notifyPost: CollectionAfterChangeHook = async ({ doc, previousDoc, req, context }) => {
  if (!isPostLive(doc) || previousDoc?._status === 'published' || context.seed) return
  const settings = await req.payload.findGlobal({ slug: 'site-settings', depth: 0 })
  const title = typeof doc.title === 'string' ? doc.title : ''
  await notifyWebhooks(req.payload, {
    event: 'post.published',
    title,
    summary: typeof doc.excerpt === 'string' && doc.excerpt ? doc.excerpt : title,
    url: siteUrl(settings) + '/news/' + encodeURIComponent(doc.slug),
    publishedAt: doc.publishedAt || doc.updatedAt || new Date().toISOString(),
  })
}

export const Posts: CollectionConfig = {
  slug: 'posts',
  // Publication hooks must see the status even on partial admin updates.
  forceSelect: { _status: true, slug: true, publishedAt: true },
  labels: {
    singular: { zh: '文章', en: 'Post' },
    plural: { zh: '文章', en: 'Posts' },
  },
  hooks: {
    beforeChange: [({ data, context }) => {
      // A one-shot publishing instruction. Never carry it forward in draft versions.
      context.sendNewsletter = data?.notifySubscribers === true
      delete data.notifySubscribers
      if (data && !data.readingMinutes && typeof data.markdown === 'string' && data.markdown.trim()) {
        data.readingMinutes = estimateReadingMinutes(data.markdown)
      }
      return data
    }],
    afterChange: [announce, notifyPost],
  },
  admin: {
    group: { zh: '内容', en: 'Content' },
    components: { beforeListTable: ['/components/admin/bulk-actions#BulkActions'] },
    useAsTitle: 'title',
    preview: doc => typeof doc.slug !== 'string' || doc._status !== 'published' ? null : '/news/' + encodeURIComponent(doc.slug),
    defaultColumns: ['title', 'category', 'publishedAt', '_status'],
  },
  versions: {
    drafts: true,
  },
  access: {
    read: ({ req }) => isStaffUser(req.user) ? true : visiblePosts(),
    create: staff,
    update: staff,
    delete: staff,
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
      name: 'slug',
      label: { zh: '路径标识 (Slug)', en: 'Slug' },
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'authors',
      type: 'relationship',
      relationTo: 'members',
      hasMany: true,
      label: { zh: '作者', en: 'Authors' },
      admin: { position: 'sidebar' },
    },
    {
      name: 'author',
      label: { zh: '备用署名', en: 'Fallback Author' },
      type: 'text',
      admin: {
        description: { zh: '未选择作者成员时显示。', en: 'Shown when no member authors are selected.' },
      },
    },
    { name: 'readingMinutes', label: { zh: '阅读时长（分钟）', en: 'Reading Time (min)' }, type: 'number', min: 1 },
    { name: 'tags', label: { zh: '标签', en: 'Tags' }, type: 'text', hasMany: true },
    {
      name: 'category',
      label: { zh: '分类', en: 'Category' },
      type: 'select',
      defaultValue: 'product',
      options: [
        { label: { zh: '产品', en: 'Product' }, value: 'product' },
        { label: { zh: '组织', en: 'Organization' }, value: 'organization' },
        { label: { zh: '科学', en: 'Science' }, value: 'science' },
        { label: { zh: '研究', en: 'Research' }, value: 'research' },
        { label: { zh: '出版', en: 'Publication' }, value: 'publication' },
      ],
    },
    {
      name: 'excerpt',
      label: { zh: '摘要', en: 'Excerpt' },
      type: 'textarea',
      localized: true,
    },
    {
      name: 'coverStyle',
      type: 'select',
      label: { zh: '自动封面风格', en: 'Generated Cover Style' },
      admin: {
        description: {
          zh: '未上传封面图时自动生成。',
          en: 'Used when no custom cover image is uploaded.',
        },
      },
      options: [
        { label: { zh: '自动', en: 'Auto' }, value: 'auto' },
        { label: { zh: '柔雾', en: 'Mist' }, value: 'mist' },
        { label: { zh: '晨光', en: 'Sunrise' }, value: 'sunrise' },
        { label: { zh: '深海', en: 'Ocean' }, value: 'ocean' },
        { label: { zh: '暮色', en: 'Dusk' }, value: 'dusk' },
      ],
    },
    { name: 'vaultMeta', type: 'textarea', admin: { hidden: true }, access: { read: ({ req }) => isStaffUser(req.user) } },
    { name: 'vaultHash', type: 'text', admin: { hidden: true } },
    { name: 'vaultPath', type: 'text', label: { zh: 'Vault 路径', en: 'Vault Path' }, index: true },
    { name: 'aliases', type: 'text', hasMany: true, label: { zh: '别名', en: 'Aliases' } },
    {
      name: 'cover',
      label: { zh: '自定义封面', en: 'Custom Cover' },
      filterOptions: { mimeType: { like: 'image/' } },
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'notifySubscribers',
      type: 'checkbox',
      virtual: true,
      defaultValue: false,
      label: { zh: '本次发布通知订阅者', en: 'Email subscribers on this publish' },
      admin: { position: 'sidebar', description: {
        zh: '仅首次立即发布时生效。保存草稿后需重新勾选，编辑已发布文章不会重发。受邮件总开关和订阅偏好限制。',
        en: 'First immediate publication only. Recheck after saving a draft. Edits never resend. Email settings and reader preferences apply.',
      } },
    },
    {
      name: 'publishedAt',
      label: { zh: '发布日期', en: 'Published Date' },
      type: 'date',
      admin: {
        position: 'sidebar',
        description: {
          zh: '留空立即上线；填写未来时间可定时发布。',
          en: 'Leave blank to publish immediately, or pick a future date to schedule.',
        },
      },
    },
    {
      name: 'featured',
      label: { zh: '置顶推荐', en: 'Featured' },
      type: 'checkbox',
      defaultValue: false,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'views',
      label: { zh: '阅读次数', en: 'Views' },
      type: 'number',
      defaultValue: 0,
      min: 0,
      admin: {
        position: 'sidebar',
        readOnly: true,
      },
    },
    {
      name: 'markdown',
      label: { zh: 'Markdown 正文', en: 'Markdown' },
      type: 'textarea',
      localized: true,
      admin: {
        rows: 18,
        description: {
          zh: '优先渲染 Markdown，留空使用下方富文本。支持 [[双链]]、![[附件]]、表格、Mermaid 与 KaTeX 公式。',
          en: 'Rendered first when present; falls back to rich text below. Supports [[wikilinks]], ![[embeds]], tables, Mermaid, and KaTeX.',
        },
      },
    },
    {
      name: 'body',
      label: { zh: '富文本正文', en: 'Rich Text' },
      type: 'richText',
      localized: true,
    },
  ],
}
