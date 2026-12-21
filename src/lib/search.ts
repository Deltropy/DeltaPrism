import { demo } from './preset'
import { liveProducts, productPath } from "./products"
import { settings, articles, announcements, members, pages } from './public-content'
import { getAllStudies } from './content/studies'
import { getSnapshotChangelog } from './changelog'
import { announcementHref, announcementTitle } from './announcements'
import { NAV_GROUPS } from '@/config/site'

export type SearchHitType = 'study' | 'news' | 'changelog' | 'page' | 'member' | 'announcement' | 'product' | 'graph'

export interface SearchHit {
  type: SearchHitType
  title: string
  subtitle: string
  href: string
}

function matches(hay: string, q: string) {
  return !q || hay.toLowerCase().includes(q)
}

export async function searchSite(query: string, lang: string): Promise<SearchHit[]> {
  const q = query.trim().toLowerCase()
  const isZh = lang.startsWith('zh')
  const hits: SearchHit[] = []

  for (const post of await articles()) {
    const title = isZh ? post.title.zh : post.title.en
    const excerpt = isZh ? post.excerpt.zh : post.excerpt.en
    const hay = `${post.title.en} ${post.title.zh} ${post.excerpt.en} ${post.excerpt.zh} ${post.tags.join(' ')}`
    if (matches(hay, q)) hits.push({ type: 'news', title, subtitle: excerpt, href: `/news/${post.slug}` })
  }

  for (const page of await pages()) {
    const title = isZh ? page.title.zh : page.title.en
    const excerpt = isZh ? page.description.zh : page.description.en
    const hay = `${page.title.en} ${page.title.zh} ${page.description.en} ${page.description.zh} ${page.slug}`
    if (matches(hay, q)) hits.push({ type: 'page', title, subtitle: excerpt || page.slug, href: page.path || `/p/${page.slug}` })
  }

  for (const person of await members()) {
    const hay = `${person.name} ${person.position || ''} ${person.bio || ''}`
    if (matches(hay, q)) {
      hits.push({
        type: 'member',
        title: person.name,
        subtitle: person.position || (isZh ? '成员' : 'Member'),
        href: `/organization/members#member-${person.id}`,
      })
    }
  }

  for (const notice of await announcements()) {
    const title = announcementTitle(notice.titles, lang)
    const href = announcementHref(notice.href) || '/'
    if (matches(`${title} ${href}`, q)) {
      hits.push({ type: 'announcement', title, subtitle: isZh ? '站点通知' : 'Announcement', href })
    }
  }

  for(const p of liveProducts(await settings(),demo)) {
    const href=productPath(p.slug)
    const description=NAV_GROUPS.find(g=>g.id==='products')?.items.find(i=>i.href===href)?.description
    const subtitle=(isZh && p.summaryZh) || p.summary || (demo && description?.[isZh?'zh':'en']) || ''
    if(p.listed && matches([p.name,p.summary,p.summaryZh,href,subtitle].join(' '),q))
      hits.push({type:'product',title:p.name,subtitle,href})
  }
  if (!demo) return hits.slice(0, 24)

  const graphTitle = isZh ? '知识图谱 · 引用关系网络' : 'Knowledge Graph · Citation Network'
  const graphSub = isZh
    ? '以力导向图谱浏览文章、实验报告与反向链接关系'
    : 'Explore interactive links and backlinks across articles and research studies'
  if (matches(`knowledge graph 知识图谱 graph backlinks wikilinks ${graphTitle} ${graphSub}`, q)) {
    hits.push({ type: 'graph', title: graphTitle, subtitle: graphSub, href: '/organization/graph' })
  }

  for (const group of NAV_GROUPS.filter(item => item.id === 'products' || item.id === 'developers')) {
    for (const item of group.items) {
      if (group.id==="products" && item.href!=="/products") continue
      if (hits.some(hit => hit.href === item.href)) continue
      const title = isZh ? item.label.zh : item.label.en
      const subtitle = isZh ? item.description.zh : item.description.en
      if (matches(`${item.label.en} ${item.label.zh} ${item.description.en} ${item.description.zh} ${item.href}`, q)) {
        hits.push({ type: 'product', title, subtitle, href: item.href })
      }
    }
  }

  for (const study of getAllStudies()) {
    const title = `${study.code} · ${study.titles[isZh ? 'zh-CN' : 'en']}`
    const summary = study.summaries[isZh ? 'zh-CN' : 'en']
    const hay = [study.code, study.slug, ...Object.values(study.titles), summary.method, summary.finding].join(' ')
    if (matches(hay, q)) hits.push({ type: 'study', title, subtitle: summary.finding, href: `/experiments/${study.slug}` })
  }

  for (const rel of getSnapshotChangelog().slice(0, 8)) {
    const title = rel.released ? `DeltaRAG Studio ${rel.id}` : 'Unreleased'
    const text = rel.bodyHtml.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
    if (matches(`${title} ${rel.date} ${text}`, q)) {
      hits.push({
        type: 'changelog',
        title: `${title}${rel.date ? ` · ${rel.date}` : ''}`,
        subtitle: text.slice(0, 140),
        href: `/changelog#${rel.id}`,
      })
    }
  }

  return hits.slice(0, 24)
}
