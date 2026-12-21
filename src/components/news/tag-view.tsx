'use client'

import React from 'react'
import Link from 'next/link'
import { ArticleLink } from './article-link'
import { ArrowLeft, Calendar, Tag } from 'lucide-react'
import { useSite } from '@/components/theme-provider'
import { getCategoryLabel, pickPostLocale, type EditorialPost } from '@/lib/content/posts'
import { PostCover } from './post-cover'

export function TagView({ tag, posts }: { tag: string; posts: EditorialPost[] }) {
  const { locale } = useSite()
  const lang = pickPostLocale(locale)
  const zh = lang === 'zh'

  return (
    <main className="mx-auto max-w-[1360px] px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
      <div className="flex flex-wrap items-center gap-4 text-sm text-[var(--dim)]">
        <Link href="/news" className="inline-flex items-center gap-1.5 transition-colors hover:text-[var(--accent)]">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{zh ? '返回博客与动态' : 'Back to News'}</span>
        </Link>
        <span>·</span>
        <Link href="/news/archive" className="inline-flex items-center gap-1.5 transition-colors hover:text-[var(--accent)]">
          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{zh ? '全部归档' : 'All Archive'}</span>
        </Link>
      </div>

      <header className="mt-6 border-b border-[var(--line)] pb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
          <Tag className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{zh ? '标签' : 'Tag'}</span>
        </div>
        <h1 className="mt-2 text-[clamp(34px,5vw,56px)] font-medium dp-display">{tag}</h1>
        <p className="mt-2 text-sm text-[var(--dim)]">
          {zh ? `共 ${posts.length} 篇相关文章` : `${posts.length} matching article${posts.length === 1 ? '' : 's'}`}
        </p>
      </header>

      <div className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
        {posts.map((card) => (
          <ArticleLink key={card.slug} href={`/news/${card.slug}`} className="group flex flex-col">
            <PostCover post={card} compact className="aspect-[16/10] w-full rounded-[22px] border border-[var(--line)]" />
            <div className="mt-4 flex items-center gap-2 text-xs font-medium text-[var(--dim)]">
              <span className="text-[var(--ink)]">{getCategoryLabel(locale, card.category)}</span>
              <span>·</span>
              <time>{card.publishedAt}</time>
            </div>
            <h2 className="mt-2 text-xl font-medium leading-snug dp-title transition-colors group-hover:text-[var(--accent)]">
              {card.title[lang]}
            </h2>
            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--dim)]">
              {card.excerpt[lang]}
            </p>
          </ArticleLink>
        ))}
      </div>
    </main>
  )
}
