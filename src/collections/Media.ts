import { mediaTitle } from '../lib/media-upload'
import { mediaDirectory } from '../lib/preset'
import { staff } from '../lib/access'
import type { CollectionConfig } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: {
    singular: { zh: '媒体', en: 'Media' },
    plural: { zh: '媒体库', en: 'Media' },
  },
  admin: {
    group: { zh: '内容', en: 'Content' },
    components: {
      beforeListTable: [
        '/components/console/fields/media-upload#MediaUpload',
        '/components/console/fields/bulk-actions#BulkActions',
      ],
    },
    defaultColumns: ['filename', 'alt', 'mimeType', 'filesize', 'createdAt'],
    description: {
      zh: '支持图片、音视频、PDF、文档与压缩包；可执行文件与脚本会被拒绝。',
      en: 'Supports images, audio, video, PDFs, documents, and archives. Executables and scripts are blocked.',
    },
  },
  hooks: {
    beforeValidate: [({ data, req, originalDoc }) => {
      if (!data || (typeof data.alt === 'string' && data.alt.trim()) || (originalDoc?.id && data.alt === undefined)) return data
      const name = req.file?.name || data.filename || originalDoc?.filename
      if (typeof name === 'string' && name) data.alt = mediaTitle(name)
      return data
    }],
  },
  access: {
    read: () => true,
    create: staff,
    update: staff,
    delete: staff,
  },
  upload: {
    staticDir: mediaDirectory,
    bulkUpload: false,
  },
  fields: [
    { name: 'vaultHash', type: 'text', admin: { hidden: true } },
    { name: 'vaultPath', type: 'text', label: { zh: 'Vault 路径', en: 'Vault Path' }, index: true },
    {
      name: 'alt',
      type: 'text',
      localized: true,
      required: true,
      label: { zh: '替代文本', en: 'Alt Text' },
      admin: {
        description: {
          zh: '留空自动使用文件名。',
          en: 'Defaults to the filename if left blank.',
        },
        components: { Field: '/components/console/fields/media-upload#MediaAlt' },
      },
    },
  ],
}
