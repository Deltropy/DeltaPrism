'use client'
import { OptionSelect, Option, useConfirm } from './controls'

import React, { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { MarkdownArticle } from '../news/markdown'
import { estimateReadingMinutes } from '@/lib/reading-time'
import { resolveMarkdown } from '@/lib/content/vault'
import { WikiIndex, useWikiIndex } from './wiki-link'
import { emptyMetadata, PostMetadata, useEditorOptions } from './post-metadata'
import { EditorBacklinks } from './editor-backlinks'
import { DocumentEditor } from './document-editor'
import { Dialog, DialogContent, DialogTitle } from '../ui/dialog'
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  SlidersHorizontal,
  Eye,
  Lock,
  PenLine,
  Save,
  Send,
  Trash2,
} from 'lucide-react'
import { useSite } from '@/components/theme-provider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Label, Textarea } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'

function localDateTime(value:string){
  const date=new Date(value)
  return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16)
}

type PostDraft = typeof emptyMetadata & {
  id?: number
  slug: string
  titleEn: string
  titleZh: string
  excerptEn: string
  excerptZh: string
  markdownEn: string
  markdownZh: string
  category: string
  tagsText: string
  featured: boolean
  series: string
  seriesOrder: string
  passwordProtected: boolean
  accessPassword: string
  passwordHint: string
  publishedAt: string
  status: 'draft' | 'published'
  notifySubscribers: boolean
}

const EMPTY: PostDraft = {
  slug: '',
  titleEn: '',
  titleZh: '',
  excerptEn: '',
  excerptZh: '',
  markdownEn: '',
  markdownZh: '',
  category: 'product',
  tagsText: '',
  ...emptyMetadata,
  featured: false,
  series: '',
  seriesOrder: '',
  passwordProtected: false,
  accessPassword: '',
  passwordHint: '',
  publishedAt: '',
  status: 'draft',
  notifySubscribers: false,
}

export function PostEditor({ postId }: { postId?: number }) {
  const router = useRouter()
  const { locale } = useSite()
  const confirmDelete = useConfirm()
  const zh = locale.startsWith('zh')

  const [form, setForm] = useState<PostDraft>(EMPTY)
  const options=useEditorOptions()
  const wiki=useWikiIndex(options.data?.notes,options.data?.media,form.vaultPath || form.slug+'.md')
  const [editLang, setEditLang] = useState<'zh' | 'en'>(zh ? 'zh' : 'en')
  const [preview,setPreview]=useState(false)
  const [settingsOpen,setSettingsOpen]=useState(false)
  const [loading, setLoading] = useState(Boolean(postId))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [savedMsg, setSavedMsg] = useState('')

  useEffect(() => {
    if (!postId) return
    let active = true
    fetch(`/api/console/posts/${postId}`)
      .then((r) => r.json())
      .then((data) => {
        if (!active || !data?.doc) return
        const d = data.doc
        setForm({
          id: d.id,
          slug: d.slug || '',
          titleEn: d.titleEn || '',
          titleZh: d.titleZh || '',
          excerptEn: d.excerptEn || '',
          excerptZh: d.excerptZh || '',
          markdownEn: d.markdownEn || '',
          markdownZh: d.markdownZh || '',
          category: d.category || 'product',
          tagsText: Array.isArray(d.tags) ? d.tags.join(', ') : '',
          author: d.author || '',
          authors:d.authors || [],cover:d.cover ?? null,coverStyle:d.coverStyle || 'auto',
          aliasesText:(d.aliases || []).join(', '),vaultPath:d.vaultPath || '',
          readingMinutes:d.readingMinutes?String(d.readingMinutes):'',
          featured: Boolean(d.featured),
          series: d.series || '',
          seriesOrder: d.seriesOrder ? String(d.seriesOrder) : '',
          passwordProtected: Boolean(d.passwordProtected),
          accessPassword: '',
          passwordHint: d.passwordHint || '',
          publishedAt: d.publishedAt || '',
          status: d.status === 'published' ? 'published' : 'draft',
          notifySubscribers: false,
        })
        setLoading(false)
      })
      .catch(() => setLoading(false))
    return () => {
      active = false
    }
  }, [postId])

  async function save(targetStatus: 'draft' | 'published') {
    setSaving(true)
    setError('')
    setSavedMsg('')
    const tags = form.tagsText
      .split(/[,，\n]/)
      .map((t) => t.trim())
      .filter(Boolean)
    const body = {
      slug: form.slug.trim() || undefined,
      titleEn: form.titleEn,
      titleZh: form.titleZh,
      excerptEn: form.excerptEn,
      excerptZh: form.excerptZh,
      markdownEn: form.markdownEn,
      markdownZh: form.markdownZh,
      category: form.category,
      tags,
      author: form.author,authors:form.authors,cover:form.cover,coverStyle:form.coverStyle,
      aliases:form.aliasesText.split(/[,，]/).map(s=>s.trim()).filter(Boolean),
      readingMinutes:form.readingMinutes?Number(form.readingMinutes):null,
      featured: form.featured,
      series: form.series,
      seriesOrder: form.seriesOrder ? Number(form.seriesOrder) : null,
      passwordProtected: form.passwordProtected,
      accessPassword: form.accessPassword || undefined,
      passwordHint: form.passwordHint,
      publishedAt: form.publishedAt,
      status: targetStatus,
      notifySubscribers: targetStatus === 'published' && form.notifySubscribers,
    }

    const url = form.id ? `/api/console/posts/${form.id}` : '/api/console/posts'
    const method = form.id ? 'PATCH' : 'POST'
    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    const data = await res.json().catch(() => ({}))
    setSaving(false)
    if (!res.ok) {
      setError(data.error || (zh ? '保存失败，请检查表单内容。' : 'Save failed.'))
      return
    }
    setForm((prev) => ({
      ...prev,
      id: data.id ?? prev.id,
      slug: data.slug ?? prev.slug,
      status: targetStatus,
      accessPassword: '',
      notifySubscribers: false,
    }))
    setSavedMsg(
      targetStatus === 'published'
        ? zh
          ? '文章已发布'
          : 'Article published'
        : zh
          ? '草稿已保存'
          : 'Draft saved',
    )
    if (!postId && data.id) {
      router.replace(`/console/posts/${data.id}`)
    }
  }

  async function remove() {
    if (!form.id) return
    if (!await confirmDelete(zh ? '确定永久删除这篇文章？' : 'Delete this article permanently?')) return
    await fetch(`/api/console/posts/${form.id}`, { method: 'DELETE' })
    router.push('/console/posts')
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (!saving) void save(form.status)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  if (loading) {
    return <div className="py-20 text-center text-sm text-[var(--dim)]">{zh ? '加载文章中...' : 'Loading article...'}</div>
  }

  const activeTitle = editLang === 'zh' ? form.titleZh : form.titleEn
  const activeExcerpt = editLang === 'zh' ? form.excerptZh : form.excerptEn
  const activeMarkdown = editLang === 'zh' ? form.markdownZh : form.markdownEn
  const charCount = activeMarkdown.replace(/\s+/g, '').length
  const estMinutes = Number(form.readingMinutes) || estimateReadingMinutes(activeMarkdown)

  return (
    <div className="space-y-5">
      {/* Top toolbar */}
      <div className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--c-hairline)] bg-[var(--c-canvas)]/95 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="sm">
            <Link href="/console/posts">
              <ArrowLeft className="h-4 w-4" />
              <span>{zh ? '返回列表' : 'Back'}</span>
            </Link>
          </Button>
          <Badge variant={form.status === 'published' ? 'success' : 'secondary'}>
            {form.status === 'published' ? (zh ? '已发布' : 'Published') : zh ? '草稿' : 'Draft'}
          </Badge>
          {savedMsg && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <Check className="h-3.5 w-3.5" />
              {savedMsg}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="ghost" onClick={()=>setSettingsOpen(true)}>
            <SlidersHorizontal size={14}/>{zh?'发布设置':'Settings'}
          </Button>
          {form.slug && form.status === 'published' && (
            <Button asChild variant="outline" size="sm">
              <a href={`/news/${form.slug}`} target="_blank" rel="noopener noreferrer">
                <span>{zh ? '查看页面' : 'View live'}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </Button>
          )}
          <Button variant="outline" size="sm" disabled={saving} onClick={() => save('draft')}>
            <Save className="h-3.5 w-3.5" />
            <span>{zh ? '保存草稿' : 'Save draft'}</span>
            <kbd className="hidden rounded bg-[var(--c-muted)] px-1 py-0.5 font-mono text-[10px] text-[var(--c-fg-muted)] sm:inline">⌘S</kbd>
          </Button>
          <Button variant="primary" size="sm" disabled={saving} onClick={() => save('published')}>
            <Send className="h-3.5 w-3.5" />
            <span>{zh ? '发布文章' : 'Publish'}</span>
          </Button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <div className="mx-auto w-full max-w-[960px]">
        {/* Left: Writing canvas */}
        <Card className="min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--panel)]/60 px-5 py-2.5">
            <div className="flex items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-0.5">
              {(['zh', 'en'] as const).map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setEditLang(l)}
                  className={
                    'cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ' +
                    (editLang === l ? 'bg-[var(--c-accent)] text-[var(--c-accent-fg)]' : 'text-[var(--dim)] hover:text-[var(--ink)]')
                  }
                >
                  {l === 'zh' ? '简体中文' : 'English'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3">
              <span className="hidden font-mono text-[11px] text-[var(--c-fg-muted)] tabular-nums sm:inline">
                {zh ? `${charCount} 字 · 约 ${estMinutes} 分钟` : `${charCount} chars · ~${estMinutes} min`}
              </span>
              <Button size="sm" variant="ghost" onClick={()=>setPreview(!preview)}>
                {preview?<PenLine size={14}/>:<Eye size={14}/>}
                {preview?(zh?'继续写作':'Edit'):(zh?'预览':'Preview')}
              </Button>
            </div>
          </div>

          <div className="space-y-4 p-5">
            <Input
              value={activeTitle}
              onChange={(e) =>
                setForm((p) => (editLang === 'zh' ? { ...p, titleZh: e.target.value } : { ...p, titleEn: e.target.value }))
              }
              placeholder={editLang === 'zh' ? '输入中文文章标题...' : 'Enter English title...'}
              className="h-12 border-0 border-b border-[var(--line)] rounded-none px-0 text-xl font-semibold focus:ring-0"
            />
            <Textarea
              rows={2}
              value={activeExcerpt}
              onChange={(e) =>
                setForm((p) => (editLang === 'zh' ? { ...p, excerptZh: e.target.value } : { ...p, excerptEn: e.target.value }))
              }
              placeholder={editLang === 'zh' ? '简要概括文章核心（用于列表摘要与 SEO）...' : 'Short summary for feeds & SEO...'}
              className="min-h-[60px] resize-none text-xs"
            />

            <WikiIndex.Provider value={wiki}><div hidden={preview}>
              <DocumentEditor key={editLang} initialContent={activeMarkdown}
                onChange={text=>setForm(p=>editLang==='zh'?{...p,markdownZh:text}:{...p,markdownEn:text})}/>
            </div></WikiIndex.Provider>
            {preview && <article className="dp-console-preview min-h-96">
              <MarkdownArticle source={resolveMarkdown(activeMarkdown,wiki.path,wiki.lookup,()=>{})}/>
            </article>}
            {form.id && <EditorBacklinks id={form.id} lang={editLang} zh={zh}/>}
          </div>
        </Card>
        <Dialog open={settingsOpen} onOpenChange={setSettingsOpen}>
          <DialogContent aria-describedby={undefined}>
            <DialogTitle className="mb-4">{zh?'发布设置':'Publishing settings'}</DialogTitle>
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">{zh ? '发布与组织' : 'Publishing'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3.5">
              <PostMetadata form={form} options={options} zh={zh} change={patch=>setForm(old=>({...old,...patch}))}/>
              <div className="space-y-1">
                <Label>{zh ? '路径标识 (Slug)' : 'URL Slug'}</Label>
                <Input
                  value={form.slug}
                  onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                  placeholder="my-article-slug"
                  className="font-mono text-xs"
                />
              </div>

              <div className="space-y-1">
                <Label>{zh ? '分类' : 'Category'}</Label>
                <OptionSelect
                  value={form.category}
                  onValueChange={(value) => setForm((p) => ({ ...p, category: value }))}
                  className="h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                >
                  <Option value="product">{zh ? '产品 (Product)' : 'Product'}</Option>
                  <Option value="research">{zh ? '研究 (Research)' : 'Research'}</Option>
                  <Option value="organization">{zh ? '组织 (Organization)' : 'Organization'}</Option>
                  <Option value="science">{zh ? '科学 (Science)' : 'Science'}</Option>
                  <Option value="publication">{zh ? '出版 (Publication)' : 'Publication'}</Option>
                </OptionSelect>
              </div>

              <div className="space-y-1">
                <Label>{zh ? '标签（逗号分隔）' : 'Tags (comma-separated)'}</Label>
                <Input
                  value={form.tagsText}
                  onChange={(e) => setForm((p) => ({ ...p, tagsText: e.target.value }))}
                  placeholder="Argus, Research, Release"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2 space-y-1">
                  <Label>{zh ? '所属专栏 / 系列' : 'Series'}</Label>
                  <Input
                    value={form.series}
                    onChange={(e) => setForm((p) => ({ ...p, series: e.target.value }))}
                    placeholder="Argus Deep Dive"
                  />
                </div>
                <div className="space-y-1">
                  <Label>{zh ? '序号' : 'Order'}</Label>
                  <Input
                    type="number"
                    min={1}
                    value={form.seriesOrder}
                    onChange={(e) => setForm((p) => ({ ...p, seriesOrder: e.target.value }))}
                    placeholder="1"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <Label>{zh ? '发布日期 / 定时发布' : 'Publish / Schedule date'}</Label>
                <Input
                  type="datetime-local"
                  value={form.publishedAt ? localDateTime(form.publishedAt) : ''}
                  onChange={(e) => setForm((p) => ({ ...p, publishedAt: e.target.value ? new Date(e.target.value).toISOString() : '' }))}
                />
              </div>

              <div className="flex items-center justify-between pt-1">
                <Label>{zh ? '置顶推荐' : 'Featured post'}</Label>
                <Switch
                  checked={form.featured}
                  onCheckedChange={(checked) => setForm((p) => ({ ...p, featured: checked }))}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label>{zh ? '本次发布邮件推送订阅者' : 'Email subscribers on publish'}</Label>
                <Switch
                  checked={form.notifySubscribers}
                  onCheckedChange={(checked) => setForm((p) => ({ ...p, notifySubscribers: checked }))}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-1.5 text-sm">
                <Lock className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>{zh ? '访问密码保护' : 'Password protection'}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>{zh ? '开启密码门禁' : 'Require password'}</Label>
                <Switch
                  checked={form.passwordProtected}
                  onCheckedChange={(checked) => setForm((p) => ({ ...p, passwordProtected: checked }))}
                />
              </div>
              {form.passwordProtected && (
                <>
                  <div className="space-y-1">
                    <Label>{zh ? '访问密码（编辑时留空保留原密码）' : 'Password (blank keeps current)'}</Label>
                    <Input
                      type="password"
                      value={form.accessPassword}
                      onChange={(e) => setForm((p) => ({ ...p, accessPassword: e.target.value }))}
                      placeholder="••••••••"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label>{zh ? '密码提示（可选）' : 'Hint (optional)'}</Label>
                    <Input
                      value={form.passwordHint}
                      onChange={(e) => setForm((p) => ({ ...p, passwordHint: e.target.value }))}
                      placeholder={zh ? '例如：请向研究组获取访问口令' : 'Optional hint shown on lock screen'}
                    />
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          {form.id && (
            <Button variant="outline" className="w-full text-red-600 hover:bg-red-500/10 hover:text-red-600" onClick={()=>{setSettingsOpen(false);void remove()}}>
              <Trash2 className="h-3.5 w-3.5" />
              <span>{zh ? '删除这篇文章' : 'Delete article'}</span>
            </Button>
          )}
          <Button className="w-full" onClick={()=>setSettingsOpen(false)}>{zh?'完成':'Done'}</Button>
        </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  )
}
