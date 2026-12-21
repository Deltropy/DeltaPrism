import type { Locale } from './i18n'
import type { SiteSetting } from '../payload-types'

export type Product = NonNullable<SiteSetting['products']>[number]
export type Scene = NonNullable<Product['scenes']>[number]

export const newProductLabels: Record<Locale, string> = {
  en: 'New',
  'zh-CN': '新',
  'zh-TW': '新',
  ja: '新登場',
  de: 'Neu',
  fr: 'Nouveau',
  es: 'Nuevo',
}

export function newProductLabel(locale: Locale) {
  return newProductLabels[locale] || newProductLabels.en
}

export const builtIns = ['deltarag','cli','argus','deltaseed','deltaprism']
export function productPath(slug: string) {
  return slug === 'cli' ? '/products/cli' : '/product/' + slug
}

export function defaultProducts(): Product[] {
  return ['DeltaRAG Studio','DeltaRAG-CLI','Argus','DeltaSeed','DeltaPrism'].map((name,i) => ({
    name, slug:builtIns[i], live:true, listed:true, isNew:builtIns[i]==='argus', id:'product'+i,
    scenes: i === 2 ? [
      {kind:'radar',id:'radar',heading:'Keep track of a question over time',headingZh:'持续跟踪你关心的问题',
        body:'Argus checks announcements, papers and community discussions, highlights changes and links each finding to its source.',
        bodyZh:'Argus 定期查看公告、论文和社区讨论，标出变化，并保留每条信息的原始出处。'},
      {kind:'research',id:'demo',heading:'How can a small open-source team get research funding?',headingZh:'小型开源团队如何获得研究资助？'},
      {kind:'evidence',id:'proof'}, {kind:'setup',id:'install'},
    ] : [{kind:'native',id:'original'+i}],
  }))
}

export function liveProducts(s: Partial<SiteSetting>, preset: boolean) {
  return (s.products ?? (preset && !s.catalogReady ? defaultProducts() : [])).filter(p => p.live)
}

export function safeProductLink(value?: string | null) {
  return value && /^(https:\/\/[^/]|\/(?!\/)|#[\w-])[^\s\\]*$/.test(value) ? value : ''
}
