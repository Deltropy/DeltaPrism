'use client'

import React, { useMemo } from 'react'
import Link from 'next/link'
import { ArticleLink } from './article-link'
import { ArrowLeft, BookMarked, Calendar, Clock, Tag } from 'lucide-react'
import { useSite } from '@/components/theme-provider'
import { getCategoryLabel, pickPostLocale, type EditorialPost } from '@/lib/content/posts'
import { groupSeries } from '@/lib/series'

export function ArchiveView({ posts }: { posts: EditorialPost[] }) {
  const { locale } = useSite()
  const lang = pickPostLocale(locale)
  const zh = lang === 'zh'

  const grouped = useMemo(() => {
    const map = new Map<string, EditorialPost[]>()
    for (const post of posts) {
      const ym = post.publishedAt.slice(0, 7) || 'Unknown'
      const list = map.get(ym) ?? []
      list.push(post)
      map.set(ym, list)
    }
    return Array.from(map.entries()).sort(([a], [b]) => b.localeCompare(a))
  }, [posts])

  const tags = useMemo(() => {
    const counts = new Map<string, number>()
    for (const post of posts) {
      for (const tag of post.tags) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1)
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  }, [posts])

  const seriesList = useMemo(() => groupSeries(posts), [posts])

  return (
    <main className="mx-auto max-w-4xl px-5 py-14 sm:px-6 sm:py-20">
      <Link
        href="/news"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--dim)] transition-colors hover:text-[var(--accent)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{zh ? '返回博客与动态' : 'Back to News'}</span>
      </Link>

      <header className="mt-6 border-b border-[var(--line)] pb-6">
        <h1 className="text-[clamp(34px,5vw,54px)] font-medium dp-display">
          {zh ? '文章归档' : 'Archive'}
        </h1>
        <p className="mt-2 text-sm text-[var(--dim)]">
          {zh ? `共 ${posts.length} 篇文章，按时间倒序排列` : `${posts.length} published articles, sorted newest first`}
        </p>
      </header>

      {seriesList.length > 0 && (
        <section className="mt-8" aria-label={zh ? '专栏合集' : 'Series'}>
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--dim)]">
            <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{zh ? '专栏合集' : 'Series & Collections'}</span>
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {seriesList.map((series) => (
              <Link
                key={series.slug}
                href={`/news/series/${encodeURIComponent(series.slug)}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--accent)]/40 bg-[var(--panel)] px-3.5 py-1 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <span>{series.name}</span>
                <span className="text-[var(--dim)]">{series.posts.length}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {tags.length > 0 && (
        <section className="mt-8" aria-label={zh ? '标签' : 'Tags'}>
          <h2 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--dim)]">
            <Tag className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{zh ? '按标签浏览' : 'Browse by tag'}</span>
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {tags.map(([tag, count]) => (
              <Link
                key={tag}
                href={`/news/tag/${encodeURIComponent(tag)}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <span>{tag}</span>
                <span className="text-[var(--dim)]">{count}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mt-10 space-y-10">
        {grouped.map(([ym, items]) => (
          <section key={ym}>
            <h2 className="flex items-center gap-2 text-lg font-medium dp-title">
              <Calendar className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>{ym}</span>
              <span className="text-xs font-normal text-[var(--dim)]">({items.length})</span>
            </h2>
            <ul className="mt-4 divide-y divide-[var(--line)] border-t border-b border-[var(--line)]">
              {items.map((post) => (
                <li key={post.slug}>
                  <ArticleLink
                    href={`/news/${post.slug}`}
                    className="group flex flex-col gap-1.5 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6"
                  >
                    <div className="min-w-0">
                      <span className="text-base font-medium transition-colors group-hover:text-[var(--accent)]">
                        {post.title[lang]}
                      </span>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[var(--dim)]">
                        <span>{getCategoryLabel(locale, post.category)}</span>
                        <span>·</span>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" aria-hidden="true" />
                          {post.readingMinutes} min
                        </span>
                      </div>
                    </div>
                    <time className="shrink-0 font-mono text-xs text-[var(--dim)]">{post.publishedAt}</time>
                  </ArticleLink>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  )
}
