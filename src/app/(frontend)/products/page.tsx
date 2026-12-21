'use client'

import Image from 'next/image'
import React from 'react'
import { ArticleLink as Link } from '@/components/news/article-link'
import { ArrowRight, ArrowUpRight, Globe, Radar, Layers, Monitor, Terminal } from 'lucide-react'
import { isAdminLink } from '@/lib/admin-links'
import { newProductLabel, productPath, safeProductLink } from '@/lib/products'
import { useOptions } from '@/components/site-options'
import { useSite } from '@/components/theme-provider'
import { SITE_CONFIG } from '@/config/site'
import { ArtCanvas, type ArtVariant } from '@/components/art-canvas'

export default function ProductsPage() {
  const { locale } = useSite()
  const { s, copy, products: listed } = useOptions()
  const isZh = locale.startsWith('zh')
  const newText = newProductLabel(locale)

  const products: Array<{
    slug: string
    name: string
    tag: string
    variant: ArtVariant | null
    icon: typeof Monitor
    href: string
    secondaryHref: string
    secondaryLabel: string
    secondaryExternal?: boolean
    description: string
  }> = [
    {
      slug: 'deltarag',
      name: 'DeltaRAG Studio',
      tag: isZh ? '可视化检索工作台' : 'Visual workspace',
      variant: 'studio-horizon',
      icon: Monitor,
      href: '/product/deltarag',
      secondaryHref: SITE_CONFIG.studioAppUrl,
      secondaryLabel: isZh ? '在线体验' : 'Try online',
      secondaryExternal: true,
      description: isZh
        ? '面向持续修订文档的可视化检索与引文审计台，支持精确页码/区域定位与历史日期快照回溯。'
        : 'Visual workspace for version-aware retrieval, exact page & region citations, and point-in-time historical queries.',
    },
    {
      slug: 'cli',
      name: 'DeltaRAG-CLI',
      tag: 'Python CLI',
      variant: 'cli-obsidian',
      icon: Terminal,
      href: '/products/cli',
      secondaryHref: SITE_CONFIG.deltaragRepo,
      secondaryLabel: 'GitHub',
      secondaryExternal: true,
      description: isZh
        ? '将增量入库、版本差分与历史查询无缝融入终端、Agent 与 CI 流水线。'
        : 'Run incremental ingestion, revision diffing, and temporal search from any terminal or CI pipeline.',
    },
    {
      slug: 'argus',
      name: 'Argus',
      tag: isZh ? '研究采集与编排' : 'Research acquisition',
      variant: null,
      icon: Radar,
      href: '/product/argus',
      secondaryHref: '/news/argus-dual-loop',
      secondaryLabel: isZh ? '技术博客' : 'Engineering blog',
      description: isZh
        ? '将长期调研目标拆成可调度的主题，自动侦察信源、生成采集脚本，并在来源变化时按需修复。'
        : 'Break a research goal into scheduled topics, scout sources and maintain collection scripts as sites change.',
    },
    {
      slug: 'deltaseed',
      name: 'DeltaSeed',
      tag: isZh ? 'SaaS 全栈框架' : 'SaaS Framework',
      variant: 'seed-emerald',
      icon: Layers,
      href: '/product/deltaseed',
      secondaryHref: SITE_CONFIG.seedRepo,
      secondaryLabel: 'GitHub',
      secondaryExternal: true,
      description: isZh
        ? '面向 AI Agent 与工程团队的全栈低代码 SaaS 底座：账号、多租户、Passkey/SSO、API Key、用量计量与计费注册表。'
        : 'Agent-oriented full-stack low-code framework for SaaS platforms — accounts, workspaces, SSO, API keys, usage metering & billing.',
    },
    {
      slug: 'deltaprism',
      name: 'DeltaPrism',
      tag: isZh ? '开源官网平台' : 'Website Platform',
      variant: 'prism-aurora',
      icon: Globe,
      href: '/product/deltaprism',
      secondaryHref: SITE_CONFIG.githubRepo,
      secondaryLabel: 'GitHub',
      secondaryExternal: true,
      description: isZh
        ? '开源全栈 TypeScript 官网与内容平台，融合高定 Landing Page、双轨 CMS + Git/MDX、3D 滚动叙事与多渠道推送。'
        : 'Open-source full-stack TypeScript website platform uniting landing pages, dual-track CMS + Git/MDX, sticky 3D stages, and feeds.',
    },
  ]

  return (
    <main className="mx-auto max-w-[1360px] px-4 py-14 sm:px-6 sm:py-24 lg:px-8">
      <div className="max-w-3xl">
        <h1 className="mt-3 text-[clamp(38px,6vw,72px)] font-medium dp-display">
          {copy('catalog') || (isZh ? `${s.organization || SITE_CONFIG.organization} 开源产品矩阵` : `Products by ${s.organization || SITE_CONFIG.organization}`)}
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-[var(--dim)] sm:text-xl">
          {copy('catalogIntro') || (isZh
            ? '从研究采集引擎 Argus、跨版本检索引擎 DeltaRAG Studio 和命令行工具 DeltaRAG-CLI，到面向 Agent 的 SaaS 底座 DeltaSeed，再到驱动本官网的 DeltaPrism。'
            : 'From research data collection with Argus and version-aware retrieval with DeltaRAG Studio and DeltaRAG-CLI, to the agent-oriented SaaS foundation DeltaSeed, to the open-source web platform DeltaPrism.')}
        </p>
      </div>

      <div className="mt-12 grid gap-7 md:grid-cols-2">
        {listed.map(product => {
          const {slug,name} = product
          const base = products.find(row=>row.slug===slug)
          const href = productPath(slug)
          const url = s.hideAdminEntry && product.url && isAdminLink(product.url) ? '' : safeProductLink(product.url)
          const item = {
            slug,name,href,icon:base?.icon || Globe,tag:base?.tag || name,
            variant:base ? base.variant : 'prism-aurora' as const,
            description:(isZh && product.summaryZh) || product.summary || base?.description,
            secondaryHref:url || base?.secondaryHref || '',
            secondaryExternal:url ? url.startsWith('https:') : base?.secondaryExternal,
            secondaryLabel:(isZh && product.actionZh) || product.action || (url ? (isZh?'了解更多':'Learn more') : base?.secondaryLabel),
          }
          const Icon = item.icon
          return (
            <div
              key={item.slug}
              className="group flex flex-col justify-between overflow-hidden rounded-[28px] border border-[var(--line)] bg-[var(--surface)] transition-colors hover:border-[var(--accent)]"
            >
              <div>
                {item.variant ? (
                  <ArtCanvas variant={item.variant} className="aspect-[16/9] w-full" />
                ) : (
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#070d18]">
                    <Image
                      src="/argus-cover.png"
                      alt=""
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                    />
                  </div>
                )}
                <div className="p-7 sm:p-9">
                  <div className="flex items-center gap-2.5">
                    <div className="dp-kicker inline-flex items-center gap-2 text-[var(--accent)]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{item.tag}</span>
                    </div>
                    {product.isNew && <span className="dp-new-mark">{newText}</span>}
                  </div>
                  <h2 className="mt-3 text-3xl font-medium dp-title">{item.name}</h2>
                  <p className="mt-3 text-base leading-relaxed text-[var(--dim)]">{!base || product.summary || (isZh && product.summaryZh) || slug === 'argus' ? item.description : copy(item.slug === 'cli' ? 'cliIntro' : item.slug === 'deltaseed' ? 'seedIntro' : item.slug === 'deltaprism' ? 'prismIntro' : 'studioIntro') || item.description}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-4 px-7 pb-8 sm:px-9">
                <Link
                  href={item.href}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[var(--ink)] px-5 py-2.5 text-sm font-medium text-[var(--surface)] transition-opacity hover:opacity-80"
                >
                  <span>{isZh ? '查看详情' : 'Explore'}</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                {!item.secondaryHref ? null : item.secondaryExternal ? (
                  <a
                    href={item.secondaryHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-medium text-[var(--accent)] hover:underline"
                  >
                    <span>{item.secondaryLabel}</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                ) : (
                  <Link
                    href={item.secondaryHref}
                    className="inline-flex items-center gap-1 text-sm font-medium text-[var(--accent)] hover:underline"
                  >
                    <span>{item.secondaryLabel}</span>
                  </Link>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </main>
  )
}
