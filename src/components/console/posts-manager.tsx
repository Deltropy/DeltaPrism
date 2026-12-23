'use client'
import { OptionSelect, Option, useConfirm } from './controls'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import {
  ArrowUpRight,
  BookMarked,
  CheckSquare,
  Edit3,
  Lock,
  PenSquare,
  Search,
  Star,
  Trash2,
} from 'lucide-react'
import { useSite } from '@/components/theme-provider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

type PostRow = {
  id: number
  slug: string
  title: { en: string; zh: string }
  category: string
  tags: string[]
  status: 'published' | 'draft'
  featured: boolean
  series: string
  passwordProtected: boolean
  views: number
  publishedAt: string | null
  updatedAt: string
}

const CATEGORIES = [
  { value: 'all', zh: '全部分类', en: 'All' },
  { value: 'product', zh: '产品', en: 'Product' },
  { value: 'research', zh: '研究', en: 'Research' },
  { value: 'organization', zh: '组织', en: 'Organization' },
  { value: 'science', zh: '科学', en: 'Science' },
  { value: 'publication', zh: '出版', en: 'Publication' },
]

export function PostsManager() {
  const { locale } = useSite()
  const confirmDelete = useConfirm()
  const zh = locale.startsWith('zh')
  const [rows, setRows] = useState<PostRow[]>([])
  const [loading, setLoading] = useState(true)
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<'all' | 'published' | 'draft'>('all')
  const [category, setCategory] = useState('all')
  const [selected, setSelected] = useState<number[]>([])
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    const params = new URLSearchParams()
    if (q.trim()) params.set('q', q.trim())
    if (status !== 'all') params.set('status', status)
    if (category !== 'all') params.set('category', category)
    const res = await fetch('/api/console/posts?' + params.toString())
    const data = await res.json().catch(() => ({ docs: [] }))
    setRows(Array.isArray(data.docs) ? data.docs : [])
    setSelected([])
    setLoading(false)
  }, [q, status, category])

  useEffect(() => {
    const t = setTimeout(load, 150)
    return () => clearTimeout(t)
  }, [load])

  const toggle = (id: number) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  const toggleAll = () =>
    setSelected((prev) => (prev.length === rows.length ? [] : rows.map((r) => r.id)))

  async function runBulk(action: 'publish' | 'draft' | 'delete') {
    if (!selected.length) return
    if (action === 'delete' && !await confirmDelete(zh ? `确定永久删除选中的 ${selected.length} 篇文章？` : `Delete ${selected.length} posts permanently?`)) {
      return
    }
    setBusy(true)
    setNotice('')
    const payload =
      action === 'delete'
        ? { collection: 'posts', action: 'delete', ids: selected }
        : { collection: 'posts', action: 'update', ids: selected, data: { status: action === 'publish' ? 'published' : 'draft' } }
    const res = await fetch('/api/admin/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const result = await res.json().catch(() => null)
    setBusy(false)
    if (res.ok) {
      setNotice(zh ? `已处理 ${result?.succeeded ?? selected.length} 篇文章` : `Updated ${result?.succeeded ?? selected.length} posts`)
      load()
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">{zh ? '文章写作台' : 'Articles'}</h2>
          <p className="text-xs text-[var(--dim)]">
            {zh ? '支持双语分屏 Markdown 写作、专栏编排、定时发布与密码保护。' : 'Bilingual Markdown writing, series, scheduling, and password protection.'}
          </p>
        </div>
        <Button asChild variant="primary">
          <Link href="/console/posts/new">
            <PenSquare className="h-4 w-4" />
            <span>{zh ? '新建文章' : 'New article'}</span>
          </Link>
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="flex flex-wrap items-center gap-3 py-4">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--dim)]" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={zh ? '搜索标题、slug、专栏或标签...' : 'Search title, slug, series, or tag...'}
              className="pl-8"
            />
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--panel)] p-1">
            {(['all', 'published', 'draft'] as const).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setStatus(s)}
                className={
                  'rounded-md px-2.5 py-1 text-xs font-medium transition-colors ' +
                  (status === s ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs' : 'text-[var(--dim)] hover:text-[var(--ink)]')
                }
              >
                {s === 'all' ? (zh ? '全部' : 'All') : s === 'published' ? (zh ? '已发布' : 'Published') : zh ? '草稿' : 'Drafts'}
              </button>
            ))}
          </div>
          <OptionSelect
            value={category}
            onValueChange={(value) => setCategory(value)}
            className="h-8 rounded-md border border-[var(--c-hairline)] bg-[var(--c-canvas)] px-2.5 text-xs text-[var(--c-fg)] outline-none focus:border-[var(--c-hairline-strong)]"
          >
            {CATEGORIES.map((c) => (
              <Option key={c.value} value={c.value}>
                {zh ? c.zh : c.en}
              </Option>
            ))}
          </OptionSelect>
        </CardContent>
      </Card>

      {/* Bulk action bar */}
      {selected.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent)]/8 px-4 py-2.5 text-xs">
          <span className="font-medium text-[var(--ink)]">
            {zh ? `已选择 ${selected.length} 篇文章` : `${selected.length} selected`}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" disabled={busy} onClick={() => runBulk('publish')}>
              {zh ? '批量发布' : 'Publish'}
            </Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => runBulk('draft')}>
              {zh ? '转为草稿' : 'Move to draft'}
            </Button>
            <Button size="sm" variant="destructive" disabled={busy} onClick={() => runBulk('delete')}>
              <Trash2 className="h-3.5 w-3.5" />
              <span>{zh ? '批量删除' : 'Delete'}</span>
            </Button>
          </div>
        </div>
      )}

      {notice && <p className="text-xs font-medium text-[var(--accent)]">{notice}</p>}

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[var(--line)] bg-[var(--panel)]/60 text-xs text-[var(--dim)]">
              <tr>
                <th className="w-10 px-4 py-3">
                  <button type="button" onClick={toggleAll} aria-label="Select all" className="text-[var(--dim)] hover:text-[var(--ink)]">
                    <CheckSquare className="h-4 w-4" />
                  </button>
                </th>
                <th className="px-4 py-3 font-medium">{zh ? '标题与标识' : 'Title'}</th>
                <th className="px-4 py-3 font-medium">{zh ? '分类' : 'Category'}</th>
                <th className="px-4 py-3 font-medium">{zh ? '状态' : 'Status'}</th>
                <th className="px-4 py-3 font-medium">{zh ? '更新时间' : 'Updated'}</th>
                <th className="px-4 py-3 text-right font-medium">{zh ? '操作' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-[var(--dim)]">
                    {zh ? '加载中...' : 'Loading...'}
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-xs text-[var(--dim)]">
                    {zh ? '没有匹配的文章' : 'No matching posts'}
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="transition-colors hover:bg-[var(--panel)]/40">
                    <td className="px-4 py-3.5">
                      <input
                        type="checkbox"
                        checked={selected.includes(row.id)}
                        onChange={() => toggle(row.id)}
                        className="size-4 accent-[var(--accent)]"
                      />
                    </td>
                    <td className="px-4 py-3.5">
                      <Link
                        href={`/console/posts/${row.id}`}
                        className="font-medium text-[var(--ink)] hover:text-[var(--accent)]"
                      >
                        {(zh ? row.title.zh || row.title.en : row.title.en || row.title.zh) || row.slug}
                      </Link>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--dim)]">
                        <span className="font-mono">/news/{row.slug}</span>
                        {row.featured && (
                          <Badge variant="warning">
                            <Star className="h-2.5 w-2.5" />
                            {zh ? '置顶' : 'Featured'}
                          </Badge>
                        )}
                        {row.series && (
                          <Badge variant="default">
                            <BookMarked className="h-2.5 w-2.5" />
                            {row.series}
                          </Badge>
                        )}
                        {row.passwordProtected && (
                          <Badge variant="outline">
                            <Lock className="h-2.5 w-2.5" />
                            {zh ? '加密' : 'Locked'}
                          </Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--dim)]">{row.category}</td>
                    <td className="px-4 py-3.5">
                      <Badge variant={row.status === 'published' ? 'success' : 'secondary'}>
                        {row.status === 'published' ? (zh ? '已发布' : 'Published') : zh ? '草稿' : 'Draft'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[var(--dim)]">{row.updatedAt.slice(0, 10)}</td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Button asChild variant="ghost" size="sm">
                          <Link href={`/console/posts/${row.id}`}>
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>{zh ? '编辑' : 'Edit'}</span>
                          </Link>
                        </Button>
                        {row.status === 'published' && (
                          <Button asChild variant="ghost" size="icon" className="h-8 w-8">
                            <a href={`/news/${row.slug}`} target="_blank" rel="noopener noreferrer" aria-label="View live">
                              <ArrowUpRight className="h-3.5 w-3.5" />
                            </a>
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
