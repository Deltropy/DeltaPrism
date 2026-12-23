import { demo } from '../lib/preset'
import { presetPath, presetPages } from '../config/preset-pages'
import { publishedOrStaff, staff } from '../lib/access'
import type { CollectionConfig } from 'payload'

export const Pages: CollectionConfig = {
  slug: 'pages',
  labels: {
    singular: { zh: '页面', en: 'Page' },
    plural: { zh: '页面', en: 'Pages' },
  },
  admin: {
    group: { zh: '内容', en: 'Content' },
    components: { beforeListTable: ['/components/console/fields/bulk-actions#BulkActions'] },
    useAsTitle: 'title',
    preview: doc => typeof doc.slug !== 'string' || doc._status !== 'published'
      ? null
      : (demo && presetPath(doc.slug)) || (doc.section === 'developer' ? '/developers/' + encodeURIComponent(doc.slug) : '/p/' + encodeURIComponent(doc.slug)),
    description: demo
      ? {
          zh: '普通页面访问路径为 /p/slug；预设页面保留原路径，取消发布即可下线。',
          en: 'Custom pages live at /p/slug. Preset pages keep their original URLs; unpublish to hide.',
        }
      : {
          zh: '发布后可通过 /p/slug 访问。',
          en: 'Published pages are available at /p/slug.',
        },
    defaultColumns: ['title', 'slug', '_status', 'updatedAt'],
  },
  versions: {
    drafts: true,
  },
  access: {
    read: publishedOrStaff,
    create: staff,
    update: staff,
    delete: args => !staff(args) ? false : demo
      ? { slug: { not_in: Object.keys(presetPages).map(key => 'deltropy-' + key) } }
      : true,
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
      access: { update: ({ doc }) => !demo || !doc?.slug || !presetPath(doc.slug) },
      type: 'text',
      required: true,
      unique: true,
      index: true,
    },
    {
      name: 'section',
      label: { zh: '页面分区', en: 'Section' },
      type: 'select',
      defaultValue: 'general',
      admin: {
        position: 'sidebar',
        description: {
          zh: '选择「开发者文档」后可通过 /developers/<slug> 访问并自动出现在文档侧栏。',
          en: 'Choose Developer Doc to serve at /developers/<slug> and list in the docs sidebar.',
        },
      },
      options: [
        { label: { zh: '普通页面 (/p/slug)', en: 'General (/p/slug)' }, value: 'general' },
        { label: { zh: '开发者文档 (/developers/slug)', en: 'Developer Doc (/developers/slug)' }, value: 'developer' },
      ],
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
      type: 'text',
      label: { zh: '备用署名', en: 'Fallback Author' },
      admin: { position: 'sidebar' },
    },
    {
      name: 'description',
      label: { zh: '页面摘要', en: 'Description' },
      type: 'textarea',
      localized: true,
    },
    {
      name: 'layout',
      label: { zh: '页面区块', en: 'Layout Blocks' },
      type: 'blocks',
      blocks: [
        {
          slug: 'hero',
          labels: { singular: { zh: '首屏横幅', en: 'Hero' }, plural: { zh: '首屏横幅', en: 'Heroes' } },
          fields: [
            { name: 'headline', label: { zh: '主标题', en: 'Headline' }, type: 'text', required: true, localized: true },
            { name: 'subheadline', label: { zh: '副标题', en: 'Subheadline' }, type: 'textarea', localized: true },
            { name: 'primaryLabel', label: { zh: '主按钮文字', en: 'Primary Label' }, type: 'text', localized: true },
            { name: 'primaryHref', label: { zh: '主按钮链接', en: 'Primary URL' }, type: 'text' },
            { name: 'secondaryLabel', label: { zh: '次按钮文字', en: 'Secondary Label' }, type: 'text', localized: true },
            { name: 'secondaryHref', label: { zh: '次按钮链接', en: 'Secondary URL' }, type: 'text' },
          ],
        },
        {
          slug: 'stickyStage',
          labels: { singular: { zh: '3D 展示区', en: 'Sticky 3D Stage' }, plural: { zh: '3D 展示区', en: 'Sticky 3D Stages' } },
          fields: [
            { name: 'eyebrow', label: { zh: '眉标', en: 'Eyebrow' }, type: 'text', localized: true },
            { name: 'heading', label: { zh: '标题', en: 'Heading' }, type: 'text', required: true, localized: true },
            { name: 'stat', label: { zh: '指标数值', en: 'Stat' }, type: 'text' },
            { name: 'caption', label: { zh: '说明', en: 'Caption' }, type: 'textarea', localized: true },
            {
              name: 'form',
              label: { zh: '模型形态', en: 'Shape' },
              type: 'select',
              defaultValue: 'helix',
              options: [
                { label: { zh: '双螺旋', en: 'Double Helix' }, value: 'helix' },
                { label: { zh: '文档切面', en: 'Document Planes' }, value: 'planes' },
                { label: { zh: '三棱镜', en: 'Triangular Prism' }, value: 'prism' },
              ],
            },
          ],
        },
        {
          slug: 'richContent',
          labels: { singular: { zh: '正文区块', en: 'Editorial Content' }, plural: { zh: '正文区块', en: 'Editorial Contents' } },
          fields: [
            { name: 'content', label: { zh: '内容', en: 'Content' }, type: 'richText', localized: true },
          ],
        },
      ],
    },
  ],
}
