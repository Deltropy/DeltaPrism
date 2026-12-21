'use client'

import type { Translations } from '@/lib/preset-pages'
import { PresetSections } from '@/components/preset-sections'
import { heroText } from '@/config/hero'
import { CustomSections } from '@/components/custom-sections'
import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { productPath } from '@/lib/products'
import { useOptions } from '@/components/site-options'
import { useSite } from '@/components/theme-provider'
import { SITE_CONFIG } from '@/config/site'

import './organization.css'

const projects = [
  ['DeltaRAG Studio', '/product/deltarag', '并排阅读不同版本的文档，追踪引文，核对当时生效的原文。', 'Compare editions side by side and trace a citation to the text in effect at the time.'],
  ['DeltaRAG-CLI', '/products/cli', '在终端同步文档、检索历史版本，把重复操作写进脚本。', 'Sync documents and search past revisions from a terminal or a script.'],
  ['Argus', '/product/argus', '把调研问题拆成多条路径，持续跟踪不同来源，保留可核验的原文。', 'Break a question into research paths, monitor sources and trace each observation to its original passage.'],
  ['DeltaPrism', '/product/deltaprism', '把笔记、研究报告和产品动态发布到同一个多语言站点。', 'Publish notes, research and product news on one multilingual site.'],
  ['DeltaSeed', '/product/deltaseed', '从已有的账号、工作空间和计费模块开始搭建 SaaS 应用。', 'Build a SaaS application with accounts, workspaces and billing in place.'],
]

// Successive outlines of the same surface, sampled at different phases.
function Contours() {
  return <svg className="org-field" viewBox="-400 -400 800 800" aria-hidden="true">
    {Array.from({ length: 76 }, (_, i) => {
      const phase = i / 75
      const points = Array.from({ length: 180 }, (_, j) => {
        const a = j * Math.PI / 90
        const r = 104 + 210 * phase + 36 * Math.sin(3*a + 4*phase) + 17 * Math.cos(5*a - 3*phase)
        return [r*Math.cos(a) + 38*Math.sin(phase*6), r*Math.sin(a)].map(n => Math.round(n*10)/10).join(',')
      })
      return <polygon key={i} points={points.join(' ')} fill="none" stroke="currentColor"
        strokeOpacity={(.16 + .58 * Math.sin(phase * 5) ** 2).toFixed(3)} />
    })}
  </svg>
}

export function OrganizationPage({ page }: { page: Translations }) {
  const { locale } = useSite()
  const { s, copy, products } = useOptions()
  const zh = locale.startsWith('zh')
  const name = s.organization || SITE_CONFIG.organization
  const content = page[locale] || (zh && page['zh-CN']) || page.en
  const email = s.email || SITE_CONFIG.email
  return <main className="org-page">
    <section className="org-hero">
      <Contours />
      <div className="org-wrap">
        <h1 className="dp-display">{content.title.replace('Deltropy', name)}</h1>
        <p>{copy('tagline') || heroText[locale][0]}</p>
        <a href="#principles">{zh ? '认识我们' : 'Our story'} ↓</a>
      </div>
    </section>
    <section id="principles" className="org-wrap">
      <h2>{copy('mission') || heroText[locale][1]}</h2>
      <p className="org-intro">{content.description?.replace('Deltropy', name)}</p>
      {s.showPrinciples !== false && <div className="org-columns">
        <PresetSections page={content} />
      </div>}
    </section>
    <CustomSections target="organization" />
    <section className="org-wrap">
      <h2>{zh ? '我们的产品' : 'Our products'}</h2>
      {products.map(product=>{
        const url = productPath(product.slug)
        const fallback = projects.find(row=>row[1]===url)
        return <Link className="org-project" key={url} href={url}>
        <h3>{product.name}</h3><p>{(zh && product.summaryZh) || product.summary || fallback?.[zh?2:3]}</p><ArrowUpRight aria-hidden="true"/>
      </Link>})}
    </section>
    <section className="org-wrap org-contact">
      <h2>{zh ? '与我们交流' : 'Get in touch'}</h2>
      <a href={'mailto:' + email}>{email}</a>
      <a href={s.repository || SITE_CONFIG.githubOrg}>GitHub ↗</a>
      <Link href="/experiments">{zh ? '实验中心' : 'Studies'} ↗</Link>
    </section>
  </main>
}
