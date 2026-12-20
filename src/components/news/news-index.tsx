'use client'

import { Choice } from '../ui/choice'
import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { motion } from 'motion/react'
import { ArrowUpRight, Calendar, Clock, Rss } from 'lucide-react'
import { useOptions } from '@/components/site-options'
import { useSite } from '@/components/theme-provider'
import { ENABLED_BLOG_CATEGORIES, type BlogCategorySlug } from '@/config/site'
import { getCategoryLabel, pickPostLocale, type EditorialPost } from '@/lib/content/posts'
import { PostCover } from '../news/post-cover'
import { SubscribeBand } from '@/components/subscribe-band'

export function NewsIndex({ posts }: { posts: EditorialPost[] }) {
  const { locale } = useSite()
  const { copy, s } = useOptions()
  const lang = pickPostLocale(locale)
  const searchParams = useSearchParams()
  const [activeCategory, setActiveCategory] = useState<'all' | BlogCategorySlug>('all')

  const enabledSlugs = useMemo(() => ENABLED_BLOG_CATEGORIES.map((c) => c.slug), [])

  useEffect(() => {
    const param = searchParams.get('category') as BlogCategorySlug | null
    if (param && enabledSlugs.includes(param)) {
      setActiveCategory(param)
    } else if (!param) {
      setActiveCategory('all')
    }
  }, [searchParams, enabledSlugs])

  const filtered = useMemo(
    () => (activeCategory === 'all' ? posts : posts.filter((p) => p.category === activeCategory)),
    [posts, activeCategory],
  )

  const featured = filtered.find(post => post.featured) || filtered[0]
  const rest = filtered.filter(post => post !== featured)
  const categories: Array<'all' | BlogCategorySlug> = ['all', ...enabledSlugs]

  return (
    <main className="mx-auto max-w-[1360px] px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--line)] pb-6">
        <div>
          <h1 className="mt-2 text-[clamp(38px,6vw,68px)] font-medium dp-display">
            {copy('newsTitle') || (lang === 'zh' ? '博客与动态' : 'Blog & Newsroom')}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/news/archive"
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] px-3.5 py-2 text-xs font-medium transition-colors hover:bg-[var(--panel)]"
          >
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{lang === 'zh' ? '归档' : 'Archive'}</span>
          </Link>
          <a
            href={lang === 'zh' ? '/rss.xml?lang=zh' : '/rss.xml'}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] px-3.5 py-2 text-xs font-medium transition-colors hover:bg-[var(--panel)]"
          >
            <Rss className="h-3.5 w-3.5" aria-hidden="true" />
            <span>RSS</span>
          </a>
          <a
            href={lang === 'zh' ? '/atom.xml?lang=zh' : '/atom.xml'}
            className="inline-flex items-center rounded-full border border-[var(--line)] px-3.5 py-2 text-xs font-medium transition-colors hover:bg-[var(--panel)]"
          >
            Atom
          </a>
          <a
            href="/feed.json"
            className="inline-flex items-center rounded-full border border-[var(--line)] px-3.5 py-2 text-xs font-medium transition-colors hover:bg-[var(--panel)]"
          >
            JSON Feed
          </a>
          {!s.hideAdminEntry && <Link
            href="/admin/collections/posts"
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--ink)] px-4 py-2 text-xs font-medium text-[var(--surface)] transition-opacity hover:opacity-80"
          >
            <span>{lang === 'zh' ? '后台管理' : 'CMS Admin'}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>}
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="mt-7 sm:hidden">
        <Choice label={lang === 'zh' ? '分类' : 'Categories'} value={activeCategory} onChange={setActiveCategory}
          options={categories.map(value => ({ value, label: getCategoryLabel(locale, value) }))} />
      </div>
      <div className="mt-7 hidden flex-wrap gap-2 sm:flex" role="tablist"  aria-label="Categories">
        {categories.map((cat) => {
          const active = activeCategory === cat
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveCategory(cat)}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                active
                  ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--surface)]'
                  : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--panel)]'
              }`}
            >
              {getCategoryLabel(locale, cat)}
            </button>
          )
        })}
      </div>

      {/* OpenAI-style Featured Split Hero Card */}
      {featured && (
        <motion.div
          key={featured.slug}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
        >
          <Link
            href={`/news/${featured.slug}`}
            className="group mt-8 grid overflow-hidden rounded-[28px] border border-[var(--line)] bg-[var(--surface)] transition-colors hover:border-[var(--accent)] lg:grid-cols-12"
          >
            <PostCover post={featured} className="aspect-[16/10] w-full lg:col-span-7 lg:aspect-auto lg:min-h-[380px]" />
            <div className="flex flex-col justify-between p-7 sm:p-10 lg:col-span-5">
              <div>
                <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-[var(--dim)]">
                  <span className="text-[var(--accent)]">
                    {getCategoryLabel(locale, featured.category)}
                  </span>
                  <span>·</span>
                  <time>{featured.publishedAt}</time>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {featured.readingMinutes} min
                  </span>
                </div>
                <h2 className="mt-4 text-[clamp(24px,3vw,36px)] font-medium leading-[1.14] dp-title transition-colors group-hover:text-[var(--accent)]">
                  {featured.title[lang]}
                </h2>
                <p className="mt-4 text-[15.5px] leading-relaxed text-[var(--dim)]">
                  {featured.excerpt[lang]}
                </p>
              </div>
              <div className="mt-6 flex flex-wrap gap-2">
                {featured.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-[var(--panel)] px-3 py-1 text-xs text-[var(--dim)]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          </Link>
        </motion.div>
      )}

      {/* 3-Column Visual Art Editorial Grid */}
      {rest.length > 0 && (
        <div className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {rest.map((card) => (
            <Link key={card.slug} href={`/news/${card.slug}`} className="group flex flex-col">
              <PostCover post={card} compact className="aspect-[16/10] w-full rounded-[22px] border border-[var(--line)]" />
              <div className="mt-4 flex items-center gap-2 text-xs font-medium text-[var(--dim)]">
                <span className="text-[var(--ink)]">{getCategoryLabel(locale, card.category)}</span>
                <span>·</span>
                <time>{card.publishedAt}</time>
              </div>
              <h3 className="mt-2 text-xl font-medium leading-snug dp-title transition-colors group-hover:text-[var(--accent)]">
                {card.title[lang]}
              </h3>
              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--dim)]">
                {card.excerpt[lang]}
              </p>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-16">
        <SubscribeBand />
      </div>
    </main>
  )
}
