'use client'

import { heroText } from '@/config/hero'
import Link from 'next/link'
import { ArticleLink } from './article-link'
import { ArrowUpRight } from 'lucide-react'
import { useSite } from '../theme-provider'
import { useOptions } from '../site-options'
import { PostCover } from './post-cover'
import { getCategoryLabel, pickPostLocale, type EditorialPost } from '@/lib/content/posts'

export function Briefing({ posts }: { posts: EditorialPost[] }) {
  const { locale } = useSite()
  const { s, copy } = useOptions()
  const isZh = locale.startsWith('zh')
  const lang = pickPostLocale(locale)
  if (s.showNews === false) return null
  return (
    <section
      id="briefing"
      className="mx-auto max-w-[1360px] px-4 py-16 sm:px-6 sm:py-24 lg:px-8"
    >
      <div className="mb-9 flex items-end justify-between gap-4">
        <div>
          <h2 className="mt-2 text-3xl font-medium dp-title sm:text-4xl">
            {copy('briefing') || heroText[locale][3]}
          </h2>
        </div>
        <Link
          href="/news"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
        >
          <span>{isZh ? '查看全部' : 'View all'}</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <div className="grid gap-x-8 gap-y-8 md:grid-cols-2">
        {posts.slice(0, s.postCount ?? 4).map((post) => {
          return (
            <ArticleLink
              key={post.slug}
              href={`/news/${post.slug}`}
              className="group flex flex-col gap-4 sm:flex-row sm:items-center"
            >
              <PostCover post={post} compact className="aspect-[16/10] w-full shrink-0 rounded-2xl border border-[var(--line)] sm:aspect-square sm:w-40" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs font-medium">
                  <span className="text-[var(--ink)]">{getCategoryLabel(locale, post.category)}</span>
                  <span className="text-[var(--dim)]">·</span>
                  <time className="text-[var(--dim)]">{post.publishedAt}</time>
                </div>
                <h3 className="mt-2 text-lg font-medium leading-snug tracking-normal transition-colors group-hover:text-[var(--accent)] sm:text-xl">
                  {post.title[lang]}
                </h3>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-[var(--dim)]">
                  {post.excerpt[lang]}
                </p>
              </div>
            </ArticleLink>
          )
        })}
      </div>
    </section>
  )
}
