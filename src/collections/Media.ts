import { guardMedia } from '../lib/media/references'
import { randomUUID } from 'node:crypto'
import { mediaFolder } from '../lib/media/folder'
import { mediaTitle } from '../lib/media-upload'
import { mediaDirectory } from '../lib/preset'
import { staff,isStaffUser } from '../lib/access'
import type { CollectionConfig } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: {
    singular: { zh: '媒体', en: 'Media' },
    plural: { zh: '媒体库', en: 'Media' },
  },
  admin: {
    group: { zh: '内容', en: 'Content' },
    defaultColumns: ['filename', 'alt', 'mimeType', 'filesize', 'createdAt'],
    description: {
      zh: '支持图片、音视频、PDF、文档与压缩包；可执行文件与脚本会被拒绝。',
      en: 'Supports images, audio, video, PDFs, documents, and archives. Executables and scripts are blocked.',
    },
  },
  hooks: {
    beforeDelete:[guardMedia],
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
    imageSizes: (['webp','avif'] as const).map(format=>({
      name:format,width:1600,height:1600,fit:'inside',withoutEnlargement:true,
      formatOptions:{format,options:{quality:format==='webp'?82:58,effort:4}},
      generateImageName:()=>randomUUID()+'.'+format,
    })),
  },
  fields: [
    { name:'directory',type:'text',index:true,maxLength:160,access:{read:({req})=>isStaffUser(req.user)},label:{zh:'媒体目录',en:'Folder'},
      validate:(value:unknown)=>mediaFolder.safeParse(value??'').success || 'Invalid folder path',
      hooks:{beforeValidate:[({value})=>typeof value==='string'?value.trim():value]} },
    { name:'prefix',type:'text',admin:{hidden:true},access:{create:()=>false,update:()=>false},
      hooks:{beforeValidate:[()=> '']} },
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
