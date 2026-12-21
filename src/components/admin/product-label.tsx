'use client'
import { useRowLabel, useTranslation } from '@payloadcms/ui'
import { productPath, type Product, type Scene } from '@/lib/products'

export function ProductLabel() {
  const {data} = useRowLabel<Product>()
  const scheduled=data.live && data.publishAt && Date.parse(data.publishAt)>Date.now()
  return <span>{data.name || '…'}　{data.slug && productPath(data.slug)}　{scheduled ? '◷ '+new Date(data.publishAt!).toLocaleString() : data.live ? '●':'○'}</span>
}
export function SceneLabel() {
  const {data} = useRowLabel<Scene>()
  const {i18n} = useTranslation()
  const labels = {native:'原有页面',hero:'首屏',text:'图文',story:'滚动特写',radar:'粒子雷达',research:'调研演示',evidence:'来源核验',setup:'本地运行'}
  const zh = i18n.language.startsWith('zh')
  return <span>{zh ? labels[data.kind] : data.kind}　{zh && data.headingZh || data.heading}</span>
}
