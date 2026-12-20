import { cache } from 'react'
import { cms } from './public-content'
import { demo } from './preset'
import { LOCALES, type Locale } from './i18n'
import { getAllStudies, getStudyData, type StudyData, type StudySummary } from './content/studies'
import type { SidebarAuthor } from '@/components/news/article-sidebar'
import type { Member } from '@/payload-types'

export type PublicStudy = StudyData & {
  authors?: SidebarAuthor[]
  author?: string
}

function localizedText(raw: unknown, fallback = ''): Record<Locale, string> {
  const map = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<Locale, string | null>>
  const base = map.en || map['zh-CN'] || (typeof raw === 'string' ? raw : '') || fallback
  const result = {} as Record<Locale, string>
  for (const locale of LOCALES) {
    result[locale] = map[locale] || (locale.startsWith('zh') ? map['zh-CN'] : map.en) || base
  }
  return result
}

function mapAuthors(raw: unknown): SidebarAuthor[] {
  if (!Array.isArray(raw)) return []
  const list: SidebarAuthor[] = []
  for (const item of raw) {
    if (item && typeof item === 'object' && 'id' in item && 'name' in item) {
      const m = item as Member
      list.push({
        id: m.id,
        name: m.name,
        position: m.position,
        listed: m.listed,
        photo: typeof m.avatar === 'object' ? m.avatar?.url : null,
      })
    }
  }
  return list
}

function docToStudy(doc: Record<string, unknown>): PublicStudy {
  const slug = String(doc.slug || '')
  const titles = localizedText(doc.title, slug)
  const methods = localizedText(doc.method, '')
  const findings = localizedText(doc.finding, '')
  const limits = localizedText(doc.limit, '')
  const summaries = {} as Record<Locale, StudySummary>
  for (const locale of LOCALES) {
    summaries[locale] = {
      method: methods[locale],
      finding: findings[locale],
      limit: limits[locale],
    }
  }
  const papers = (doc.paperHtml && typeof doc.paperHtml === 'object' ? doc.paperHtml : {}) as Partial<Record<Locale, string | null>>
  const rawMetrics = Array.isArray(doc.metrics) ? doc.metrics : []
  const metrics = rawMetrics
    .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object' && 'label' in m))
    .map((m) => ({
      label: String(m.label || ''),
      value: Number(m.value ?? 0),
      max: Number(m.max ?? 100) || 100,
      suffix: String(m.suffix ?? ''),
    }))
  const analysis =
    doc.analysis && typeof doc.analysis === 'object'
      ? (doc.analysis as StudyData['analysis'])
      : { headers: [], rows: [] }

  return {
    id: typeof doc.order === 'number' ? doc.order : 0,
    slug,
    code: String(doc.code || slug),
    group: 'evidenceGroup',
    reportUrl: typeof doc.reportUrl === 'string' ? doc.reportUrl : '',
    metricsUnit: typeof doc.metricsUnit === 'string' ? doc.metricsUnit : '',
    titles,
    summaries,
    metrics,
    analysis,
    paperZh: papers['zh-CN'] || (typeof doc.paperHtml === 'string' ? doc.paperHtml : '') || '',
    paperEn: papers.en || '',
    authors: mapAuthors(doc.authors),
    author: typeof doc.author === 'string' && doc.author.trim() ? doc.author.trim() : 'Deltropy Research',
  }
}

export const publicStudies = cache(async (): Promise<PublicStudy[]> => {
  const builtin = demo ? getAllStudies() : []
  const client = await cms()
  if (!client) return builtin
  try {
    const { docs } = await client.find({
      collection: 'studies' as never,
      locale: 'all',
      depth: 2,
      draft: false,
      pagination: false,
      where: { _status: { equals: 'published' } },
      sort: 'order',
    })
    const cmsStudies = (docs as unknown as Record<string, unknown>[]).map(docToStudy)
    if (!demo) return cmsStudies
    const bySlug = new Map<string, PublicStudy>()
    for (const s of builtin) bySlug.set(s.slug, s)
    for (const s of cmsStudies) bySlug.set(s.slug, s)
    return Array.from(bySlug.values()).sort((a, b) => a.id - b.id)
  } catch {
    return builtin
  }
})

export const publicStudy = cache(async (slug: string): Promise<PublicStudy | null> => {
  const client = await cms()
  if (client) {
    try {
      const { docs } = await client.find({
        collection: 'studies' as never,
        locale: 'all',
        depth: 2,
        limit: 1,
        draft: false,
        where: { and: [{ slug: { equals: slug } }, { _status: { equals: 'published' } }] },
      })
      if (docs[0]) return docToStudy(docs[0] as unknown as Record<string, unknown>)
    } catch {
      // Fall back to static study JSON when table is not yet migrated.
    }
  }
  return demo ? getStudyData(slug) : null
})
