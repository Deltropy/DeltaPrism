'use client'
import { createContext, useContext, useMemo } from 'react'
import { liveProducts, productPath } from '@/lib/products'
import { isAdminLink } from '@/lib/admin-links'
import type { SiteSetting } from '@/payload-types'
import { ENABLED_NAV_GROUPS, type NavGroupConfig } from '@/config/site'
import { useSite } from './theme-provider'

const IsPreset = createContext(false)
export const SiteOptions = createContext<Partial<SiteSetting>>({})
export function useOptions() {
  const s = useContext(SiteOptions)
  const preset = useContext(IsPreset)
  const { locale } = useSite()
  const copy = (key: keyof SiteSetting) => {
    if (locale !== 'en' && locale !== 'zh-CN' &&
      ['tagline','mission','scrollLabel','briefing','studioIntro','studioAction'].includes(String(key)) &&
      preset) return ''
    const value = (locale.startsWith('zh') && s[(String(key) + 'Zh') as keyof SiteSetting]) || s[key]
    return typeof value === 'string' ? value : ''
  }
  const products = useMemo(()=>liveProducts(s,preset).filter(p=>p.listed),[s,preset])
  const groups = useMemo(() => {
    const newsroom = s.newsroom !== false
    const result: NavGroupConfig[] = []
    for (const group of ENABLED_NAV_GROUPS) {
      if (s[('nav_' + group.id) as keyof SiteSetting] === false) continue
      const items = s.links?.length ? s.links.flatMap(i => {
        if (i.menu !== group.id || i.hidden || !i.href) return []
        return [{ label: { en: i.en, zh: i.zh || i.en }, href: i.href, external: i.href.startsWith('https:'),
          description: { en: '', zh: '' } }]
      }) : group.items
      const filtered = items.filter(i =>
        (!newsroom || !['/news','/news?category=organization'].includes(i.href)) &&
        (!s.hideAdminEntry || !isAdminLink(i.href)))
      if (group.id === 'developers' && preset && s.links?.length) {
        const guide = group.items.find(item => item.href === '/developers/argus')
        if (guide && !s.links.some(item => item.href === guide.href)) {
          filtered.splice(Math.min(2, filtered.length), 0, guide)
        }
      }
      if (group.id === 'products' && preset) {
        const extra = filtered.filter(item=>!/^\/product\/|^\/products\/cli$/.test(item.href))
        const entries = products.flatMap(product=>{
          const href = productPath(product.slug)
          if (s.links?.some(item=>item.href===href && item.hidden)) return []
          const old = filtered.find(item=>item.href===href)
          const label = {en:product.name,zh:product.name}
          return [old ? {...old,...(s.catalogReady ? {label} : {})} : {href,label,description:{en:'',zh:''}}]
        })
        filtered.splice(0,filtered.length,...entries,...extra)
      }
      if (group.id === 'organization') {
        const shortcuts = [
          { href: '/organization/members', label: { en: 'Members', zh: '成员' }, description: { en: '', zh: '' } },
          { href: '/organization/graph', label: { en: 'Knowledge Graph', zh: '知识图谱' }, description: { en: '', zh: '' } },
        ]
        let index = 1
        for (const shortcut of shortcuts) {
          if (!s.links?.some(item => item.href === shortcut.href) && !filtered.some(item => item.href === shortcut.href)) {
            filtered.splice(Math.min(index, filtered.length), 0, shortcut)
          }
          const at = filtered.findIndex(item => item.href === shortcut.href)
          if (at >= 0) index = at + 1
        }
      }
      if (filtered.length) result.push({ ...group, items: filtered })
    }
    if (newsroom) result.push({
      id: 'newsroom', enabled: true,
      label: { en: 'Newsroom', 'zh-CN': '新闻', 'zh-TW': '新聞', ja: 'ニュース', fr: 'Actualités', de: 'News', es: 'Noticias' },
      items: [['/news','Latest news','全部资讯'],['/moments','Moments','动态瞬间'],['/news?category=product','Product news','产品动态'],
        ['/news?category=organization','Announcements','组织公告'],['/news?category=research','Research','研究动态']]
        .map(([href,en,zh]) => ({ href, label: { en, zh }, description: { en: '', zh: '' } })),
    })
    return result
  }, [s, preset, products])
  return { s, copy, groups, products }
}
export function PublicOptions({ value, children, preset = false }: { preset?: boolean; value: Partial<SiteSetting>; children: React.ReactNode }) {
  return <IsPreset.Provider value={preset}><SiteOptions.Provider value={value}>{children}</SiteOptions.Provider></IsPreset.Provider>
}
