'use client'

import React, { useRef } from 'react'
import { CustomSections } from '@/components/custom-sections'
import type { Translations } from '@/lib/preset-pages'
import { PresetSections } from '@/components/preset-sections'
import { ArticleSidebar, type SidebarAuthor } from '@/components/news/article-sidebar'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSite } from '@/components/theme-provider'
import { useOptions } from '@/components/site-options'

export type DeveloperLink = {
  href: string
  label: { en: string; zh: string }
}

export function Guide({
  page,
  authors,
  author,
  extraDocs,
}: {
  page: Translations
  authors?: SidebarAuthor[]
  author?: string
  extraDocs?: DeveloperLink[]
}) {
  const { locale } = useSite()
  const { groups, s } = useOptions()
  const zh = locale.startsWith('zh')
  const content = page[locale] || (zh && page['zh-CN']) || page.en
  const path = usePathname()
  const bodyRef = useRef<HTMLDivElement>(null)

  const baseLinks = groups.find((g) => g.id === 'developers')?.items ?? []
  const seen = new Set(baseLinks.map((l) => l.href))
  const links = [...baseLinks, ...(extraDocs ?? []).filter((d) => !seen.has(d.href))]

  const docNav = (
    <nav aria-label={zh ? '开发者文档' : 'Developer docs'} className="grid gap-2.5 text-sm">
      <h2 className="mb-1 text-xs font-semibold uppercase tracking-wider text-[var(--dim)]">
        {zh ? '开发者文档' : 'Developer docs'}
      </h2>
      {links.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={path === item.href ? 'page' : undefined}
          className="text-[var(--dim)] transition-colors hover:text-[var(--ink)] aria-[current=page]:font-medium aria-[current=page]:text-[var(--accent)]"
        >
          {item.label[zh ? 'zh' : 'en']}
        </Link>
      ))}
    </nav>
  )

  return (
    <main className="mx-auto grid max-w-6xl items-start gap-8 px-5 pt-12 pb-24 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-14 lg:pt-20 lg:pb-28">
      <ArticleSidebar
        content={bodyRef}
        slug={path}
        authors={authors}
        author={author || s.organization || 'Deltropy'}
        zh={zh}
        extra={docNav}
      />
      <article className="min-w-0 overflow-x-clip">
        <h1 className="dp-display text-balance text-4xl font-medium sm:text-6xl">{content.title}</h1>
        <p className="mt-6 mb-12 text-xl leading-relaxed text-[var(--dim)]">{content.description}</p>
        <div ref={bodyRef}>
          <PresetSections page={content} guide />
          <CustomSections target={path.slice(1)} />
        </div>
      </article>
    </main>
  )
}
