'use client'
import { ArticleSidebar } from './article-sidebar'
import { PostCover } from './post-cover'
import dynamic from 'next/dynamic'
import React from 'react'
import Link from 'next/link'
import { ArticleLink } from './article-link'
import { ArrowLeft, ArrowRight, ArrowUpRight, BookMarked, Check, Clock, Link2 } from 'lucide-react'
import type { Locale } from '@/lib/i18n'
import { useSite } from '@/components/theme-provider'
import {
  getCategoryLabel,
  pickPostLocale,
  type EditorialPost,
} from '@/lib/content/posts'
import { SubscribeBand } from '@/components/subscribe-band'
import { NewsSkeleton } from '@/components/pending'
import { ArticleComments } from './comments'
import { ViewCounter } from '@/components/view-counter'

const RichText = dynamic(
  () => import('@payloadcms/richtext-lexical/react').then(mod => mod.RichText),
  { loading: () => <NewsSkeleton article /> },
)

const MarkdownArticle = dynamic(
  () => import('./markdown').then(mod => mod.MarkdownArticle),
  { loading: () => <NewsSkeleton article /> },
)

export function ArticleReader({
  post,
  related,
  newer,
  older,
  series,
}: {
  post: EditorialPost
  related: EditorialPost[]
  newer?: EditorialPost | null
  older?: EditorialPost | null
  series?: { name: string; slug: string; posts: EditorialPost[]; index: number } | null
}) {
  const { locale } = useSite()
  const lang = pickPostLocale(locale)
  const [copiedLink, setCopiedLink] = React.useState(false)
  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopiedLink(true)
      window.setTimeout(() => setCopiedLink(false), 1800)
    } catch {}
  }
  const preferences: Locale[] = [locale, lang === 'zh' ? 'zh-CN' : 'en', 'en', 'zh-CN']
  const key = preferences.find(
    k => !!post.markdown?.[k]?.trim() || !!post.body?.[k],
  ) ?? locale
  const content = React.useRef<HTMLDivElement>(null)
  const body = post.body?.[key]
  const markdown = post.markdown?.[key]?.trim()

  return (
    <main className="mx-auto grid max-w-6xl items-start gap-8 px-5 pt-12 pb-24 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-14 lg:pt-20 lg:pb-28">
      <ViewCounter kind="post" slug={post.slug} />
      <ArticleSidebar content={content} post={post} zh={lang === 'zh'} />
      <article className="min-w-0 overflow-x-clip">
      <Link
        href="/news"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--dim)] transition-colors hover:text-[var(--accent)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{lang === 'zh' ? '返回动态专栏' : 'Back to News'}</span>
      </Link>

      <header className="mt-8 border-b border-[var(--line)] pb-8">
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium">
          <span className="text-[var(--accent)]">{getCategoryLabel(locale, post.category)}</span>
          <span className="text-[var(--dim)]">·</span>
          <time className="text-[var(--dim)]">{post.publishedAt}</time>
          <span className="text-[var(--dim)]">·</span>
          <span className="inline-flex items-center gap-1 text-[var(--dim)]">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {post.readingMinutes} min
          </span>
        </div>

        <h1 className="mt-4 text-[clamp(30px,5vw,52px)] font-medium dp-display">
          {post.localizedTitles?.[locale] || post.title[lang]}
        </h1>

        <p className="mt-5 text-lg leading-relaxed text-[var(--dim)] sm:text-xl">
          {post.excerpt[lang]}
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {post.tags.map((tag) => (
              <Link
                key={tag}
                href={`/news/tag/${encodeURIComponent(tag)}`}
                className="rounded-full bg-[var(--panel)] px-2.5 py-1 text-xs text-[var(--dim)] transition-colors hover:text-[var(--accent)]"
              >
                {tag}
              </Link>
            ))}
          </div>
          <button
            type="button"
            onClick={copyLink}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] px-3 py-1 text-xs font-medium text-[var(--dim)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            {copiedLink ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Link2 className="h-3.5 w-3.5" aria-hidden="true" />}
            <span>{copiedLink ? (lang === 'zh' ? '已复制链接' : 'Link copied') : (lang === 'zh' ? '复制链接' : 'Copy link')}</span>
          </button>
        </div>
      </header>

      <PostCover post={post} className={post.cover ? 'mt-10 h-auto w-full rounded-2xl' : 'mt-10 aspect-[2/1] w-full rounded-2xl'} />
      {series && series.posts.length > 0 && (
        <aside
          aria-label={lang === 'zh' ? '所属专栏' : 'Article series'}
          className="mt-8 rounded-2xl border border-[var(--line)] bg-[var(--panel)]/55 p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              href={`/news/series/${encodeURIComponent(series.slug)}`}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--ink)] hover:text-[var(--accent)]"
            >
              <BookMarked className="h-4 w-4 text-[var(--accent)]" aria-hidden="true" />
              <span>{series.name}</span>
            </Link>
            <span className="text-xs text-[var(--dim)]">
              {lang === 'zh'
                ? `第 ${series.index + 1} / ${series.posts.length} 篇`
                : `Part ${series.index + 1} of ${series.posts.length}`}
            </span>
          </div>
          <ol className="mt-3.5 grid gap-1.5 text-sm">
            {series.posts.map((item, idx) => {
              const current = item.slug === post.slug
              return (
                <li key={item.slug} className="flex items-baseline gap-2.5">
                  <span className="w-5 shrink-0 font-mono text-xs text-[var(--dim)]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  {current ? (
                    <span className="font-medium text-[var(--accent)]">{item.title[lang]}</span>
                  ) : (
                    <ArticleLink
                      href={`/news/${item.slug}`}
                      className="text-[var(--dim)] transition-colors hover:text-[var(--ink)] hover:underline"
                    >
                      {item.title[lang]}
                    </ArticleLink>
                  )}
                </li>
              )
            })}
          </ol>
        </aside>
      )}
      <div ref={content} className="dp-paper mt-10">
        {markdown ? <MarkdownArticle source={markdown} embeds={post.embeds} /> : body && <RichText data={body} />}
        {!markdown && !body && post.sections.map((section, idx) => (
          <section key={idx} className="mb-10">
            <h2>{section.heading[lang]}</h2>
            {section.paragraphs[lang].map((para, pIdx) => (
              <p key={pIdx}>{para}</p>
            ))}
          </section>
        ))}

        {post.relatedStudy && (
          <div className="my-10 rounded-2xl border border-[var(--line)] bg-[var(--panel)]/60 p-6">
            <p className="!mt-0 text-sm text-[var(--dim)]">
              {lang === 'zh' ? '完整实验数据与可复现证据：' : 'Full benchmark tables and reproducible methodology:'}
            </p>
            <Link
              href={post.relatedStudy}
              className="mt-2 inline-flex items-center gap-1.5 font-medium text-[var(--accent)] hover:underline"
            >
              <span>{lang === 'zh' ? '查看对应研究报告' : 'Read full research study'}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>

      {!!post.links?.length && (
        <section className="mt-12 border-t border-[var(--line)] pt-8">
          <h2 className="text-xl font-medium">{lang === 'zh' ? '本文引用' : 'Links in this article'}</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {post.links.map(link => (
              <ArticleLink
                key={link.slug}
                href={'/news/' + encodeURIComponent(link.slug)}
                className="group rounded-2xl border border-[var(--line)] p-4 transition-colors hover:border-[var(--accent)]"
              >
                <span className="font-medium text-[var(--accent)] group-hover:underline">{link.title[lang]}</span>
              </ArticleLink>
            ))}
          </div>
        </section>
      )}

      {!!post.backlinks?.length && (
        <section className="mt-12 border-t border-[var(--line)] pt-8">
          <h2 className="text-xl font-medium">{lang === 'zh' ? '反向链接' : 'Backlinks'}</h2>
          <p className="mt-1 text-sm text-[var(--dim)]">
            {lang === 'zh' ? '以下文章引用了本文' : 'Articles that link to this one'}
          </p>
          <div className="mt-4 grid gap-3">
            {post.backlinks.map(link => {
              const snippet = link.excerpt?.[lang] || link.excerpt?.[lang === 'zh' ? 'en' : 'zh']
              return (
                <ArticleLink
                  key={link.slug}
                  href={'/news/' + encodeURIComponent(link.slug)}
                  className="group block rounded-2xl border border-[var(--line)] p-4 transition-colors hover:border-[var(--accent)]"
                >
                  <span className="font-medium text-[var(--accent)] group-hover:underline">{link.title[lang]}</span>
                  {!!snippet && <p className="mt-1 text-sm leading-relaxed text-[var(--dim)]">{snippet}</p>}
                </ArticleLink>
              )
            })}
          </div>
        </section>
      )}

      {(newer || older) && (
        <nav
          aria-label={lang === 'zh' ? '上下篇导航' : 'Article navigation'}
          className="mt-12 grid gap-4 border-t border-[var(--line)] pt-8 sm:grid-cols-2"
        >
          {newer ? (
            <ArticleLink
              href={`/news/${newer.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-[var(--line)] p-5 transition-colors hover:border-[var(--accent)]"
            >
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--dim)]">
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                {lang === 'zh' ? '上一篇（更新）' : 'Newer post'}
              </span>
              <span className="mt-2 text-base font-medium leading-snug group-hover:text-[var(--accent)]">
                {newer.title[lang]}
              </span>
            </ArticleLink>
          ) : <div />}
          {older ? (
            <ArticleLink
              href={`/news/${older.slug}`}
              className="group flex flex-col justify-between rounded-2xl border border-[var(--line)] p-5 text-right transition-colors hover:border-[var(--accent)]"
            >
              <span className="inline-flex items-center justify-end gap-1.5 text-xs font-medium text-[var(--dim)]">
                {lang === 'zh' ? '下一篇（更早）' : 'Older post'}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <span className="mt-2 text-base font-medium leading-snug group-hover:text-[var(--accent)]">
                {older.title[lang]}
              </span>
            </ArticleLink>
          ) : <div />}
        </nav>
      )}

      {related.length > 0 && (
        <div className="mt-14 border-t border-[var(--line)] pt-10">
          <h2 className="text-lg font-semibold dp-title">
            {lang === 'zh' ? '延伸阅读' : 'More articles'}
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {related.map((item) => (
              <ArticleLink
                key={item.slug}
                href={`/news/${item.slug}`}
                className="group rounded-2xl border border-[var(--line)] p-5 transition-colors hover:border-[var(--accent)]"
              >
                <span className="dp-kicker text-[var(--accent)]">
                  {getCategoryLabel(locale, item.category)}
                </span>
                <h3 className="mt-2 text-base font-medium leading-snug group-hover:text-[var(--accent)]">
                  {item.title[lang]}
                </h3>
              </ArticleLink>
            ))}
          </div>
        </div>
      )}

      <ArticleComments slug={post.slug} />

      <div className="mt-14">
        <SubscribeBand />
      </div>
      </article>
    </main>
  )
}
