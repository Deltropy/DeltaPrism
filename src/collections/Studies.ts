import type { CollectionConfig } from 'payload'
import { isStaffUser, staff } from '../lib/access'

export const Studies: CollectionConfig = {
  slug: 'studies',
  labels: {
    singular: { zh: '实验报告', en: 'Study' },
    plural: { zh: '实验报告', en: 'Studies' },
  },
  admin: {
    group: { zh: '内容', en: 'Content' },
    components: { beforeListTable: ['/components/console/fields/bulk-actions#BulkActions'] },
    useAsTitle: 'title',
    preview: (doc) =>
      typeof doc.slug !== 'string' || doc._status !== 'published'
        ? null
        : '/experiments/' + encodeURIComponent(doc.slug),
    defaultColumns: ['code', 'title', 'slug', 'order', '_status'],
    description: {
      zh: '实验报告展示在 /experiments/<slug>，支持动画指标条、对比表格与完整正文。',
      en: 'Studies render at /experiments/<slug> with animated metric bars, analysis tables, and full reports.',
    },
  },
  versions: {
    drafts: true,
  },
  access: {
    read: ({ req }) => (isStaffUser(req.user) ? true : { _status: { equals: 'published' } }),
    create: staff,
    update: staff,
    delete: staff,
  },
  fields: [
    {
      name: 'code',
      label: { zh: '编号', en: 'Code' },
      type: 'text',
      required: true,
      admin: { placeholder: 'Exp 11' },
    },
    {
      name: 'slug',
      label: { zh: '路径标识 (Slug)', en: 'Slug' },
      type: 'text',
      required: true,
      unique: true,
      index: true,
      admin: { placeholder: 'exp11' },
    },
    {
      name: 'order',
      label: { zh: '排序与粒子形态', en: 'Order / Visual Mode' },
      type: 'number',
      defaultValue: 11,
      admin: { position: 'sidebar' },
    },
    {
      name: 'title',
      label: { zh: '标题', en: 'Title' },
      type: 'text',
      required: true,
      localized: true,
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
      defaultValue: 'Deltropy Research',
      admin: { position: 'sidebar' },
    },
    {
      name: 'reportUrl',
      label: { zh: '源码 / 原始报告链接', en: 'Source Report URL' },
      type: 'text',
      validate: (value: string | null | undefined) =>
        !value || /^https?:\/\/[^\s]+$/.test(value) || '请输入 HTTP 或 HTTPS 地址',
    },
    {
      name: 'method',
      label: { zh: '实验范围与方法', en: 'Scope & Method' },
      type: 'textarea',
      localized: true,
    },
    {
      name: 'finding',
      label: { zh: '核心结论', en: 'Key Finding' },
      type: 'textarea',
      localized: true,
    },
    {
      name: 'limit',
      label: { zh: '边界与局限', en: 'Limitations' },
      type: 'textarea',
      localized: true,
    },
    {
      name: 'metricsUnit',
      label: { zh: '指标单位说明', en: 'Metrics Unit' },
      type: 'text',
    },
    {
      name: 'metrics',
      label: { zh: '可视化指标条（带动画）', en: 'Animated Metric Bars' },
      type: 'array',
      fields: [
        { name: 'label', label: { zh: '指标名', en: 'Label' }, type: 'text', required: true },
        { name: 'value', label: { zh: '数值', en: 'Value' }, type: 'number', required: true },
        { name: 'max', label: { zh: '满值（用于柱状比例）', en: 'Max Scale' }, type: 'number', required: true, defaultValue: 100 },
        { name: 'suffix', label: { zh: '后缀（如 %、ms）', en: 'Suffix' }, type: 'text', defaultValue: '%' },
      ],
    },
    {
      name: 'analysis',
      label: { zh: '对比分析表格（JSON）', en: 'Analysis Table (JSON)' },
      type: 'json',
      admin: {
        description: {
          zh: '格式：{"headers":["指标","值"],"rows":[["A","99%"]]}',
          en: 'Format: {"headers":["Metric","Value"],"rows":[["A","99%"]]}',
        },
      },
    },
    {
      name: 'paperHtml',
      label: { zh: '完整报告正文（HTML）', en: 'Full Report Body (HTML)' },
      type: 'textarea',
      localized: true,
      admin: { rows: 16 },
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
  ],
}
