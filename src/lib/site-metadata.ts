import { heroText } from '@/config/hero'
import type { Locale } from './i18n'
import type { SiteSetting } from '@/payload-types'

export const DELTROPY_SEARCH_DESCRIPTION = 'Deltropy builds open-source tools for evolving knowledge. Explore Argus, DeltaRAG Studio, DeltaRAG-CLI, DeltaPrism, DeltaSeed, and our research and updates.'

export function searchDescription(settings: Partial<SiteSetting>, demo: boolean) {
  return settings.description?.trim() || (demo ? DELTROPY_SEARCH_DESCRIPTION : 'Blog')
}

const titleKeys = {
  en: 'title', 'zh-CN': 'titleZh', 'zh-TW': 'titleZhTw',
  ja: 'titleJa', de: 'titleDe', fr: 'titleFr', es: 'titleEs',
} as const

export function siteTitle(settings: Partial<SiteSetting>, locale: Locale, demo: boolean) {
  return settings[titleKeys[locale]] || (locale.startsWith('zh') && settings.titleZh) ||
    settings.title || settings.organization || (demo ? 'Deltropy' : 'My Site')
}

export function homeTitle(settings: Partial<SiteSetting>, locale: Locale, demo: boolean) {
  const title = siteTitle(settings, locale, demo)
  const tagline = locale === 'zh-CN' ? settings.taglineZh || settings.tagline : locale === 'en' ? settings.tagline : null
  return demo && ((!settings[titleKeys[locale]] && !settings.title) || title === settings.organization)
    ? title + ' — ' + (tagline || heroText[locale][0])
    : title
}

type Labels = [string, string, string, string, string, string, string]
const paths: Record<string, Labels> = {
  '/news': ['News','新闻','新聞','ニュース','Nachrichten','Actualités','Noticias'],
  '/products': ['Products','产品','產品','製品','Produkte','Produits','Productos'],
  '/organization': ['About','关于','關於','組織について','Über uns','À propos','Acerca de'],
  '/organization/members': ['Members','成员','成員','メンバー','Mitglieder','Membres','Miembros'],
  '/experiments': ['Research','研究中心','研究中心','研究','Forschung','Recherche','Investigación'],
  '/changelog': ['Changelog','更新日志','更新日誌','更新履歴','Änderungsprotokoll','Journal des versions','Registro de cambios'],
  '/developers/studio': ['Run DeltaRAG Studio','部署 DeltaRAG Studio','部署 DeltaRAG Studio','DeltaRAG Studio の実行','DeltaRAG Studio ausführen','Exécuter DeltaRAG Studio','Ejecutar DeltaRAG Studio'],
  '/developers/cli': ['CLI guide','命令行指南','命令列指南','CLI ガイド','CLI-Anleitung','Guide CLI','Guía CLI'],
  '/developers/argus': ['Argus guide','Argus 指南','Argus 指南','Argus ガイド','Argus-Anleitung','Guide Argus','Guía Argus'],
  '/developers/seed': ['DeltaSeed guide','DeltaSeed 指南','DeltaSeed 指南','DeltaSeed ガイド','DeltaSeed-Anleitung','Guide DeltaSeed','Guía DeltaSeed'],
  '/developers/prism': ['Deploy DeltaPrism','部署 DeltaPrism','部署 DeltaPrism','DeltaPrism の配置','DeltaPrism bereitstellen','Déployer DeltaPrism','Desplegar DeltaPrism'],
  '/developers/feeds': ['Feed integration','订阅源接入','訂閱源接入','フィード連携','Feed-Integration','Intégration des flux','Integración de fuentes'],
}
const productNames: Record<string,string> = {
  '/product/deltarag': 'DeltaRAG Studio', '/products/studio':'DeltaRAG Studio',
  '/product/argus':'Argus', '/products/cli':'DeltaRAG-CLI', '/product/deltaprism':'DeltaPrism', '/product/deltaseed':'DeltaSeed',
}
const localeOrder: Locale[] = ['en','zh-CN','zh-TW','ja','de','fr','es']

export function pageTitle(path: string, settings: Partial<SiteSetting>, locale: Locale) {
  if (path === '/') return ''
  if (path === '/news') {
    const custom = (locale.startsWith('zh') && settings.newsTitleZh) || settings.newsTitle
    if (custom && custom !== 'Blog & Newsroom' && custom !== '博客与动态') return custom
  }
  const product = settings.products?.find(p=>p.live && (p.slug==='cli'?'/products/cli':'/product/'+p.slug)===path)
  if (product) return product.name
  if (productNames[path]) return productNames[path]
  if (paths[path]) return paths[path][localeOrder.indexOf(locale)]
  const custom = settings.links?.find(item => !item.hidden && item.href === path)
  return custom ? (locale.startsWith('zh') && custom.zh) || custom.en : ''
}
