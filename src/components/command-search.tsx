'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useArticleNavigation } from './news/article-link'
import { Bell, Box, FileText, FlaskConical, History, Network, Newspaper, Search, Users, X } from 'lucide-react'
import { useSite } from './theme-provider'
import type { SearchHit, SearchHitType } from '@/lib/search'

const icons: Record<SearchHitType, typeof Search> = {
  study: FlaskConical,
  news: Newspaper,
  changelog: History,
  page: FileText,
  member: Users,
  announcement: Bell,
  product: Box,
  graph: Network,
}

type FilterKey = 'all' | 'news' | 'study' | 'product' | 'page' | 'graph'

function Highlight({ text, query }: { text: string; query: string }) {
  const q = query.trim()
  if (!q) return <>{text}</>
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const parts = text.split(new RegExp(`(${escaped})`, 'ig'))
  if (parts.length === 1) return <>{text}</>
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === q.toLowerCase() ? (
          <mark
            key={i}
            className="rounded bg-[var(--accent)]/20 px-0.5 text-[var(--ink)]"
          >
            {part}
          </mark>
        ) : (
          <React.Fragment key={i}>{part}</React.Fragment>
        ),
      )}
    </>
  )
}

export function CommandSearch({ demo = true }: { demo?: boolean }) {
  const { locale } = useSite()
  const isZh = locale.startsWith('zh')
  const { navigate, indicator } = useArticleNavigation()

  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<FilterKey>('all')
  const [hits, setHits] = useState<SearchHit[]>([])
  const [selected, setSelected] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOpen((prev) => !prev)
      } else if (e.key === 'Escape') {
        setOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!open) return
    inputRef.current?.focus()
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(query)}&lang=${encodeURIComponent(locale)}`, {
        signal: controller.signal,
      })
        .then((r) => r.json())
        .then((d: { hits?: SearchHit[] }) => {
          setHits(d.hits || [])
          setSelected(0)
        })
        .catch(() => {})
    }, 90)
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [open, query, locale])

  const filtered = useMemo(() => {
    if (filter === 'all') return hits
    return hits.filter((hit) => hit.type === filter)
  }, [hits, filter])

  useEffect(() => {
    setSelected(0)
  }, [filter])

  const go = (href: string) => {
    setOpen(false)
    setQuery('')
    setFilter('all')
    navigate(href)
  }

  const onInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelected((s) => Math.min(Math.max(0, filtered.length - 1), s + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelected((s) => Math.max(0, s - 1))
    } else if (e.key === 'Enter' && filtered[selected]) {
      e.preventDefault()
      go(filtered[selected].href)
    }
  }

  const filters: Array<{ key: FilterKey; label: string }> = [
    { key: 'all', label: isZh ? '全部' : 'All' },
    { key: 'news', label: isZh ? '文章' : 'News' },
    ...(demo
      ? [
          { key: 'product' as const, label: isZh ? '产品与文档' : 'Products & Docs' },
          { key: 'study' as const, label: isZh ? '实验' : 'Studies' },
          { key: 'graph' as const, label: isZh ? '图谱' : 'Graph' },
        ]
      : []),
    { key: 'page', label: isZh ? '页面' : 'Pages' },
  ]

  return (
    <>
      {indicator}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={isZh ? '全站搜索' : 'Search'}
        title={isZh ? '搜索 (⌘K)' : 'Search (⌘K)'}
        className="grid size-10 place-items-center rounded-full"
      >
        <Search size={19} strokeWidth={1.75} aria-hidden="true" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isZh ? '全站搜索' : 'Search DeltaPrism'}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/45 px-4 pt-[11vh] backdrop-blur-sm"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 border-b border-[var(--line)] px-4 py-3">
              <Search className="h-4 w-4 shrink-0 text-[var(--dim)]" aria-hidden="true" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={onInputKeyDown}
                placeholder={
                  demo
                    ? (isZh ? '搜索文章、产品、文档、实验与知识图谱...' : 'Search news, products, docs, studies & graph...')
                    : (isZh ? '搜索文章、页面、成员、通知...' : 'Search news, pages, members, announcements...')
                }
                className="flex-1 bg-transparent text-sm text-[var(--ink)] outline-none placeholder:text-[var(--dim)]"
              />
              <kbd className="hidden rounded border border-[var(--line)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--dim)] sm:inline-block">
                ESC
              </kbd>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="grid h-7 w-7 place-items-center rounded-lg text-[var(--dim)] hover:bg-[var(--panel)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Category filter bar */}
            <div className="flex flex-wrap gap-1.5 border-b border-[var(--line)] px-3 py-2">
              {filters.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  aria-pressed={filter === item.key}
                  onClick={() => setFilter(item.key)}
                  className={`cursor-pointer rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                    filter === item.key
                      ? 'bg-[var(--ink)] text-[var(--surface)]'
                      : 'text-[var(--dim)] hover:bg-[var(--panel)] hover:text-[var(--ink)]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="max-h-[52vh] overflow-y-auto p-2">
              {filtered.length === 0 ? (
                <p className="px-3 py-8 text-center text-sm text-[var(--dim)]">
                  {isZh ? '没有找到匹配内容' : 'No matching results'}
                </p>
              ) : (
                filtered.map((hit, idx) => (
                  <button
                    key={`${hit.type}-${hit.href}`}
                    type="button"
                    onClick={() => go(hit.href)}
                    onMouseEnter={() => setSelected(idx)}
                    className={`flex w-full cursor-pointer items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${
                      idx === selected ? 'bg-[var(--panel)]' : 'hover:bg-[var(--panel)]/60'
                    }`}
                  >
                    <span className="mt-0.5 text-[var(--accent)]">
                      {React.createElement(icons[hit.type], { className: 'h-4 w-4', 'aria-hidden': true })}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-[var(--ink)]">
                        <Highlight text={hit.title} query={query} />
                      </span>
                      <span className="mt-0.5 block truncate text-xs text-[var(--dim)]">
                        <Highlight text={hit.subtitle} query={query} />
                      </span>
                    </span>
                  </button>
                ))
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[var(--line)] px-4 py-2 text-[11px] text-[var(--dim)]">
              <span>{isZh ? '↑↓ 选择 · ↵ 打开 · Esc 关闭' : '↑↓ Navigate · ↵ Open · Esc Close'}</span>
              <span className="font-mono">⌘K</span>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
