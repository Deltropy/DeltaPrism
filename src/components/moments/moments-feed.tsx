'use client'

import React, { useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import Markdown from 'react-markdown'
import gfm from 'remark-gfm'
import { Pin, Rss, Sparkles, Tag } from 'lucide-react'
import type { PublicMoment } from '@/lib/moments'
import { useSite } from '@/components/theme-provider'
import { ImageLightbox } from '@/components/news/image-lightbox'

function formatMomentDate(iso: string, zh: boolean) {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10)
  return new Intl.DateTimeFormat(zh ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function MomentsFeed({
  items,
  initialTag,
}: {
  items: PublicMoment[]
  initialTag?: string
}) {
  const { locale } = useSite()
  const zh = locale.startsWith('zh')
  const [selectedTag, setSelectedTag] = useState(initialTag || '')
  const feedRef = useRef<HTMLDivElement>(null)

  const allTags = useMemo(() => {
    const counts = new Map<string, number>()
    for (const item of items) {
      for (const t of item.tags) counts.set(t, (counts.get(t) || 0) + 1)
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
  }, [items])

  const filtered = useMemo(
    () => (selectedTag ? items.filter((item) => item.tags.includes(selectedTag)) : items),
    [items, selectedTag],
  )

  return (
    <main className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <header className="border-b border-[var(--line)] pb-8">
        <div className="dp-kicker inline-flex items-center gap-2 text-[var(--accent)]">
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{zh ? '动态瞬间' : 'Moments'}</span>
        </div>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
          <h1 className="text-4xl font-medium dp-display sm:text-5xl">
            {zh ? '瞬间与速记' : 'Moments & Notes'}
          </h1>
          <a
            href={'/moments/rss.xml' + (zh ? '?lang=zh' : '')}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] px-3.5 py-1.5 text-xs font-medium text-[var(--dim)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <Rss className="h-3.5 w-3.5" aria-hidden="true" />
            <span>RSS</span>
          </a>
        </div>
        <p className="mt-3 text-base leading-relaxed text-[var(--dim)]">
          {zh
            ? '记录版本进展、研究随笔、工程片段与日常更新。'
            : 'Short-form release updates, engineering notes, and research milestones.'}
        </p>

        {allTags.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedTag('')}
              className={
                'rounded-full px-3 py-1 text-xs font-medium transition-colors ' +
                (!selectedTag
                  ? 'bg-[var(--ink)] text-[var(--surface)]'
                  : 'border border-[var(--line)] text-[var(--dim)] hover:text-[var(--ink)]')
              }
            >
              {zh ? '全部' : 'All'} ({items.length})
            </button>
            {allTags.map(([tag, count]) => (
              <button
                key={tag}
                type="button"
                onClick={() => setSelectedTag(selectedTag === tag ? '' : tag)}
                className={
                  'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors ' +
                  (selectedTag === tag
                    ? 'bg-[var(--accent)] text-white'
                    : 'border border-[var(--line)] text-[var(--dim)] hover:border-[var(--accent)] hover:text-[var(--accent)]')
                }
              >
                <Tag className="h-3 w-3" aria-hidden="true" />
                <span>{tag}</span>
                <span className="opacity-70">{count}</span>
              </button>
            ))}
          </div>
        )}
      </header>

      <div ref={feedRef} className="mt-8 space-y-5">
        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-[var(--line)] px-6 py-14 text-center text-sm text-[var(--dim)]">
            {zh ? '暂无动态内容。' : 'No moments yet.'}
          </div>
        ) : (
          filtered.map((item) => {
            const text = zh ? item.content.zh || item.content.en : item.content.en || item.content.zh
            const avatar = item.authors?.[0]?.photo
            return (
              <article
                key={item.id}
                id={`moment-${item.id}`}
                className="rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-6 transition-colors hover:border-[var(--line)] sm:p-7"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {avatar ? (
                      <img src={avatar} alt="" data-no-lightbox="true" className="size-9 rounded-full object-cover" />
                    ) : (
                      <span className="inline-flex size-9 items-center justify-center rounded-full bg-[var(--panel)] text-xs font-semibold text-[var(--accent)]">
                        {item.author.slice(0, 1).toUpperCase()}
                      </span>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-[var(--ink)]">{item.author}</span>
                        {item.pinned && (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)]">
                            <Pin className="h-3 w-3" aria-hidden="true" />
                            {zh ? '置顶' : 'Pinned'}
                          </span>
                        )}
                      </div>
                      <time className="text-xs text-[var(--dim)]">{formatMomentDate(item.publishedAt, zh)}</time>
                    </div>
                  </div>
                </div>

                <div className="dp-markdown mt-4 text-[15px] leading-relaxed text-[var(--ink)]">
                  <Markdown
                    remarkPlugins={[gfm]}
                    components={{
                      a({ href, children }) {
                        if (typeof href === 'string' && href.startsWith('/')) {
                          return (
                            <Link href={href} className="text-[var(--accent)] hover:underline">
                              {children}
                            </Link>
                          )
                        }
                        return (
                          <a href={href} target="_blank" rel="noopener noreferrer" className="text-[var(--accent)] hover:underline">
                            {children}
                          </a>
                        )
                      },
                    }}
                  >
                    {text}
                  </Markdown>
                </div>

                {item.media.length > 0 && (
                  <div
                    className={
                      'mt-4 grid gap-2.5 ' +
                      (item.media.length === 1
                        ? 'grid-cols-1'
                        : item.media.length === 2
                          ? 'grid-cols-2'
                          : 'grid-cols-2 sm:grid-cols-3')
                    }
                  >
                    {item.media.map((img, idx) => (
                      <img
                        key={img.url + idx}
                        src={img.url}
                        alt={img.alt}
                        className="max-h-80 w-full rounded-2xl border border-[var(--line)] object-cover"
                      />
                    ))}
                  </div>
                )}

                {item.tags.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <button
                        key={tag}
                        type="button"
                        onClick={() => setSelectedTag(selectedTag === tag ? '' : tag)}
                        className="rounded-full bg-[var(--panel)] px-2.5 py-0.5 text-xs text-[var(--dim)] transition-colors hover:text-[var(--accent)]"
                      >
                        #{tag}
                      </button>
                    ))}
                  </div>
                )}
              </article>
            )
          })
        )}
      </div>

      <ImageLightbox content={feedRef} zh={zh} />
    </main>
  )
}
