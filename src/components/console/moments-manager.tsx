'use client'
import { useConfirm } from './controls'

import React, { useCallback, useEffect, useState } from 'react'
import { ArrowUpRight, Eye, EyeOff, Pin, Send, Sparkles, Trash2 } from 'lucide-react'
import { useSite } from '@/components/theme-provider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Label, Textarea } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'

type MomentRow = {
  id: number
  content: { en: string; zh: string }
  tags: string[]
  author: string
  pinned: boolean
  published: boolean
  publishedAt: string
}

export function MomentsManager() {
  const { locale } = useSite()
  const confirmDelete = useConfirm()
  const zh = locale.startsWith('zh')

  const [rows, setRows] = useState<MomentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [contentZh, setContentZh] = useState('')
  const [contentEn, setContentEn] = useState('')
  const [tagsText, setTagsText] = useState('')
  const [pinned, setPinned] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    const res = await fetch('/api/console/moments')
    const data = await res.json().catch(() => ({ docs: [] }))
    setRows(Array.isArray(data.docs) ? data.docs : [])
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  async function publish(e: React.FormEvent) {
    e.preventDefault()
    if (!contentZh.trim() && !contentEn.trim()) return
    setSubmitting(true)
    setError('')
    const tags = tagsText
      .split(/[,，\s#]+/)
      .map((t) => t.trim())
      .filter(Boolean)
    const res = await fetch('/api/console/moments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contentEn, contentZh, tags, pinned, published: true }),
    })
    setSubmitting(false)
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      setError(data.error || 'Failed to publish moment')
      return
    }
    setContentZh('')
    setContentEn('')
    setTagsText('')
    setPinned(false)
    load()
  }

  async function patchMoment(id: number, patch: Record<string, unknown>) {
    await fetch(`/api/console/moments/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    })
    load()
  }

  async function deleteMoment(id: number) {
    if (!await confirmDelete(zh ? '删除这条动态？' : 'Delete this moment?')) return
    await fetch(`/api/console/moments/${id}`, { method: 'DELETE' })
    load()
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">{zh ? '动态瞬间' : 'Moments'}</h2>
          <p className="text-xs text-[var(--dim)]">
            {zh ? '随时发布研发速记、版本更新与简短动态，自动同步至 /moments 与 /moments/rss.xml。' : 'Publish quick updates synced to /moments and /moments/rss.xml.'}
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <a href="/moments" target="_blank" rel="noopener noreferrer">
            <span>{zh ? '查看公开时间线' : 'View /moments'}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </Button>
      </div>

      {/* Quick composer */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Sparkles className="h-4 w-4 text-[var(--accent)]" />
            <span>{zh ? '发一条新动态' : 'New moment'}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={publish} className="space-y-3.5">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1">
                <Label>{zh ? '中文正文（支持 Markdown）' : 'Chinese copy (Markdown)'}</Label>
                <Textarea
                  rows={3}
                  value={contentZh}
                  onChange={(e) => setContentZh(e.target.value)}
                  placeholder={zh ? '记录今天的进展、想法或版本发布...' : 'Optional Chinese version...'}
                />
              </div>
              <div className="space-y-1">
                <Label>{zh ? '英文正文（支持 Markdown）' : 'English copy (Markdown)'}</Label>
                <Textarea
                  rows={3}
                  value={contentEn}
                  onChange={(e) => setContentEn(e.target.value)}
                  placeholder="Share a quick update or release note..."
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-1 flex-wrap items-center gap-3">
                <Input
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                  placeholder={zh ? '标签（逗号分隔，如 Release, Argus）' : 'Tags (comma-separated)'}
                  className="max-w-xs"
                />
                <label className="flex items-center gap-2 text-xs text-[var(--dim)]">
                  <Switch checked={pinned} onCheckedChange={setPinned} />
                  <span>{zh ? '置顶' : 'Pin'}</span>
                </label>
              </div>
              <Button type="submit" variant="primary" disabled={submitting || (!contentZh.trim() && !contentEn.trim())}>
                <Send className="h-3.5 w-3.5" />
                <span>{submitting ? (zh ? '发布中...' : 'Posting...') : zh ? '立即发布' : 'Post moment'}</span>
              </Button>
            </div>
            {error && <p className="text-xs text-red-500">{error}</p>}
          </form>
        </CardContent>
      </Card>

      {/* Moments list */}
      <div className="space-y-3">
        {loading ? (
          <Card>
            <CardContent className="py-10 text-center text-xs text-[var(--dim)]">{zh ? '加载中...' : 'Loading...'}</CardContent>
          </Card>
        ) : rows.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-xs text-[var(--dim)]">
              {zh ? '数据库中暂无动态，使用上方编辑器发第一条吧。' : 'No moments saved in database yet.'}
            </CardContent>
          </Card>
        ) : (
          rows.map((item) => (
            <Card key={item.id}>
              <CardContent className="flex flex-col justify-between gap-4 py-4 sm:flex-row sm:items-start">
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--dim)]">
                    <span className="font-medium text-[var(--ink)]">{item.author || 'Staff'}</span>
                    <span>·</span>
                    <span>{item.publishedAt.slice(0, 16).replace('T', ' ')}</span>
                    {item.pinned && <Badge variant="default">{zh ? '置顶' : 'Pinned'}</Badge>}
                    {!item.published && <Badge variant="secondary">{zh ? '隐藏' : 'Hidden'}</Badge>}
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--ink)]">
                    {(zh ? item.content.zh || item.content.en : item.content.en || item.content.zh) || ''}
                  </p>
                  {item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {item.tags.map((t) => (
                        <Badge key={t} variant="outline">
                          #{t}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    title={item.pinned ? (zh ? '取消置顶' : 'Unpin') : zh ? '置顶' : 'Pin'}
                    onClick={() => patchMoment(item.id, { pinned: !item.pinned })}
                  >
                    <Pin className={item.pinned ? 'h-4 w-4 text-[var(--accent)]' : 'h-4 w-4'} />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title={item.published ? (zh ? '隐藏' : 'Hide') : zh ? '公开' : 'Publish'}
                    onClick={() => patchMoment(item.id, { published: !item.published })}
                  >
                    {item.published ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-red-500 hover:bg-red-500/10 hover:text-red-600"
                    onClick={() => deleteMoment(item.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
