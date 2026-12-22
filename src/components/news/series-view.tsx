'use client'

import React from 'react'
import Link from 'next/link'
import { ArticleLink } from './article-link'
import { ArrowLeft, BookMarked, Clock, Lock } from 'lucide-react'
import { useSite } from '@/components/theme-provider'
import { getCategoryLabel, pickPostLocale, type EditorialPost } from '@/lib/content/posts'

export function SeriesView({
  name,
  posts,
}: {
  name: string
  posts: EditorialPost[]
}) {
  const { locale } = useSite()
  const lang = pickPostLocale(locale)
  const zh = lang === 'zh'

  return (
    <main className="mx-auto max-w-4xl px-5 py-14 sm:px-6 sm:py-20">
      <Link
        href="/news/archive"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--dim)] transition-colors hover:text-[var(--accent)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{zh ? '返回归档与专栏' : 'Back to Archive'}</span>
      </Link>

      <header className="mt-6 border-b border-[var(--line)] pb-6">
        <div className="dp-kicker inline-flex items-center gap-2 text-[var(--accent)]">
          <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{zh ? '文章专栏' : 'Series'}</span>
        </div>
        <h1 className="mt-2.5 text-[clamp(32px,5vw,52px)] font-medium dp-display">{name}</h1>
        <p className="mt-2 text-sm text-[var(--dim)]">
          {zh ? `共收录 ${posts.length} 篇文章，按连载顺序排列` : `${posts.length} articles in reading order`}
        </p>
      </header>

      <ol className="mt-8 space-y-4">
        {posts.map((post, idx) => (
          <li key={post.slug}>
            <ArticleLink
              href={`/news/${post.slug}`}
              className="group flex flex-col gap-3 rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 transition-colors hover:border-[var(--accent)] sm:flex-row sm:items-start sm:gap-5"
            >
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--panel)] font-mono text-sm font-semibold text-[var(--accent)]">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5 text-xs text-[var(--dim)]">
                  <span className="font-medium text-[var(--accent)]">{getCategoryLabel(locale, post.category)}</span>
                  <span>·</span>
                  <time>{post.publishedAt}</time>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" aria-hidden="true" />
                    {post.readingMinutes} min
                  </span>
                  {post.passwordProtected && (
                    <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      {zh ? '加密' : 'Protected'}
                    </span>
                  )}
                </div>
                <h2 className="mt-2 text-xl font-medium dp-title transition-colors group-hover:text-[var(--accent)]">
                  {post.title[lang]}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">{post.excerpt[lang]}</p>
              </div>
            </ArticleLink>
          </li>
        ))}
      </ol>
    </main>
  )
}
