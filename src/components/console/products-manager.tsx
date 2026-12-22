'use client'

import React, { useCallback, useEffect, useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  LayoutGrid,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import { useSite } from '@/components/theme-provider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Label, Textarea } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

type ProductItem = {
  id?: string
  name: string
  slug: string
  live?: boolean | null
  listed?: boolean | null
  isNew?: boolean | null
  publishAt?: string | null
  summary?: string | null
  summaryZh?: string | null
  action?: string | null
  actionZh?: string | null
  url?: string | null
  scenes?: Array<Record<string, unknown>> | null
}

type ReleaseItem = {
  id: number
  releaseKey: string
  slug: string
  version: string
  source: string
  externalUrl: string
  publishAt: string | null
  retired: boolean
  createdAt: string
}

export function ProductsManager() {
  const { locale } = useSite()
  const zh = locale.startsWith('zh')

  const [homeStyle, setHomeStyle] = useState<'classic' | 'tiles'>('classic')
  const [products, setProducts] = useState<ProductItem[]>([])
  const [releases, setReleases] = useState<ReleaseItem[]>([])
  const [isAdmin, setIsAdmin] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  // Independent landing upload state
  const [uploadSlug, setUploadSlug] = useState('argus')
  const [extUrl, setExtUrl] = useState('')
  const [extVer, setExtVer] = useState('1.0.0')
  const [releaseBusy, setReleaseBusy] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await fetch('/api/console/products')
    const data = await res.json().catch(() => ({}))
    setHomeStyle(data.homeStyle === 'tiles' ? 'tiles' : 'classic')
    setProducts(Array.isArray(data.products) ? data.products : [])
    setReleases(Array.isArray(data.releases) ? data.releases : [])
    setIsAdmin(Boolean(data.isAdmin))
    if (Array.isArray(data.products) && data.products[0]?.slug) {
      setUploadSlug((prev) => prev || data.products[0].slug)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const updateProduct = (index: number, patch: Partial<ProductItem>) => {
    setProducts((prev) => prev.map((p, i) => (i === index ? { ...p, ...patch } : p)))
  }

  const moveProduct = (index: number, delta: -1 | 1) => {
    setProducts((prev) => {
      const target = index + delta
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      ;[next[index], next[target]] = [next[target], next[index]]
      return next
    })
  }

  const addProduct = () => {
    setProducts((prev) => [
      ...prev,
      {
        name: 'New Product',
        slug: `product-${prev.length + 1}`,
        live: false,
        listed: true,
        isNew: false,
        summary: '',
        summaryZh: '',
        scenes: [{ kind: 'hero', heading: 'New Product', headingZh: '新产品' }],
      },
    ])
  }

  async function saveCatalog() {
    setSaving(true)
    setMsg('')
    setErr('')
    const res = await fetch('/api/console/products', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ homeStyle, products }),
    })
    const data = await res.json().catch(() => ({}))
    setSaving(false)
    if (!res.ok) {
      setErr(data.error || 'Failed to save catalog')
      return
    }
    setMsg(zh ? '产品与首页风格已保存' : 'Catalog and homepage style saved')
    load()
  }

  async function callLandingApi(payload: Record<string, unknown>) {
    setReleaseBusy(true)
    setErr('')
    setMsg('')
    const res = await fetch('/api/admin/landings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-admin-landings': '1' },
      body: JSON.stringify(payload),
    })
    const data = await res.json().catch(() => ({}))
    setReleaseBusy(false)
    if (!res.ok) {
      setErr(data.error || 'Landing operation failed')
      return
    }
    setMsg(zh ? '独立落地页操作已完成' : 'Landing release updated')
    load()
  }

  async function handleJsonFile(file: File | undefined) {
    if (!file) return
    const text = await file.text()
    try {
      const artifact = JSON.parse(text)
      await callLandingApi({ action: 'upload', artifact })
    } catch {
      setErr(zh ? '无法解析上传的 JSON 构建包' : 'Invalid JSON artifact')
    }
  }

  if (loading) {
    return <div className="py-20 text-center text-sm text-[var(--dim)]">{zh ? '加载中...' : 'Loading...'}</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold tracking-tight">{zh ? '产品与落地页' : 'Products & Landings'}</h2>
          <p className="text-xs text-[var(--dim)]">
            {zh ? '切换首页风格、编排产品顺序、开关橙色「新」字样，以及发布独立构建包。' : 'Configure homepage layout, product order, “New” marks, and independent landing builds.'}
          </p>
        </div>
        <Button variant="primary" disabled={saving} onClick={saveCatalog}>
          <Save className="h-4 w-4" />
          <span>{saving ? (zh ? '保存中...' : 'Saving...') : zh ? '保存产品配置' : 'Save catalog'}</span>
        </Button>
      </div>

      {msg && (
        <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
          <Check className="h-3.5 w-3.5" />
          {msg}
        </p>
      )}
      {err && <p className="rounded-xl bg-red-500/10 px-4 py-2.5 text-xs text-red-600 dark:text-red-400">{err}</p>}

      <Tabs defaultValue="catalog">
        <TabsList>
          <TabsTrigger value="catalog">
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>{zh ? '首页风格与产品目录' : 'Homepage & Catalog'}</span>
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger value="releases">
              <Upload className="h-3.5 w-3.5" />
              <span>{zh ? `独立落地页版本 (${releases.length})` : `Landing builds (${releases.length})`}</span>
            </TabsTrigger>
          )}
        </TabsList>

        <TabsContent value="catalog" className="space-y-5">
          {/* Homepage style */}
          <Card>
            <CardHeader>
              <CardTitle className="text-sm">{zh ? '首页视觉风格' : 'Homepage style'}</CardTitle>
              <CardDescription>{zh ? '可随时切换并预览不同风格，无需重新部署。' : 'Switch layouts or preview instantly.'}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  ['classic', zh ? '海底白门 / 经典首页' : 'Ocean Doorway / Classic', zh ? '沉浸式首屏叙事 + 资讯简报与多卡片产品区' : 'Immersive hero showcase with editorial cards'],
                  ['tiles', zh ? '简约平铺' : 'Minimal Tiles', zh ? '首项通栏 + 桌面柔和双列平铺，完整适配亮暗模式与「新」标识' : 'Full-width lead + paired desktop tiles with full theme support'],
                ] as const
              ).map(([value, title, desc]) => (
                <div
                  key={value}
                  onClick={() => setHomeStyle(value)}
                  className={
                    'cursor-pointer rounded-xl border p-4 transition-colors ' +
                    (homeStyle === value ? 'border-[var(--accent)] bg-[var(--accent)]/6' : 'border-[var(--line)] hover:border-[var(--ink)]/30')
                  }
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold">{title}</span>
                    <div className="flex items-center gap-2">
                      {homeStyle === value && <Badge variant="default">{zh ? '当前' : 'Active'}</Badge>}
                      <a
                        href={`/?homeStyle=${value}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-0.5 text-xs text-[var(--accent)] hover:underline"
                      >
                        <span>{zh ? '预览' : 'Preview'}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                  <p className="mt-1.5 text-xs text-[var(--dim)]">{desc}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Product list */}
          <div className="space-y-3">
            {products.map((product, idx) => (
              <Card key={product.id || product.slug + idx}>
                <CardContent className="space-y-4 py-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="inline-flex size-7 items-center justify-center rounded-lg bg-[var(--panel)] font-mono text-xs text-[var(--dim)]">
                        {idx + 1}
                      </span>
                      <span className="font-semibold text-[var(--ink)]">{product.name}</span>
                      <span className="font-mono text-xs text-[var(--dim)]">/product/{product.slug}</span>
                      {product.isNew && <span className="dp-new-mark">{zh ? '新' : 'New'}</span>}
                    </div>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="icon" className="h-8 w-8" disabled={idx === 0} onClick={() => moveProduct(idx, -1)}>
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button variant="ghost" size="icon" className="h-8 w-8" disabled={idx === products.length - 1} onClick={() => moveProduct(idx, 1)}>
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-red-500 hover:bg-red-500/10"
                        onClick={() => setProducts((prev) => prev.filter((_, i) => i !== idx))}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="space-y-1">
                      <Label>{zh ? '产品名称' : 'Name'}</Label>
                      <Input value={product.name} onChange={(e) => updateProduct(idx, { name: e.target.value })} />
                    </div>
                    <div className="space-y-1">
                      <Label>{zh ? '路径标识' : 'Slug'}</Label>
                      <Input value={product.slug} onChange={(e) => updateProduct(idx, { slug: e.target.value })} className="font-mono text-xs" />
                    </div>
                    <div className="space-y-1">
                      <Label>{zh ? '按钮外链 / 路径' : 'Action URL'}</Label>
                      <Input value={product.url || ''} onChange={(e) => updateProduct(idx, { url: e.target.value })} placeholder="https://..." />
                    </div>
                    <div className="space-y-1">
                      <Label>{zh ? '定时发布' : 'Schedule at'}</Label>
                      <Input
                        type="datetime-local"
                        value={product.publishAt ? String(product.publishAt).slice(0, 16) : ''}
                        onChange={(e) => updateProduct(idx, { publishAt: e.target.value ? new Date(e.target.value).toISOString() : null })}
                      />
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="space-y-1">
                      <Label>{zh ? '中文简介' : 'Summary (ZH)'}</Label>
                      <Textarea rows={2} value={product.summaryZh || ''} onChange={(e) => updateProduct(idx, { summaryZh: e.target.value })} className="min-h-[60px]" />
                    </div>
                    <div className="space-y-1">
                      <Label>{zh ? '英文简介' : 'Summary (EN)'}</Label>
                      <Textarea rows={2} value={product.summary || ''} onChange={(e) => updateProduct(idx, { summary: e.target.value })} className="min-h-[60px]" />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-6 border-t border-[var(--line)] pt-3 text-xs">
                    <label className="flex items-center gap-2">
                      <Switch checked={Boolean(product.live)} onCheckedChange={(c) => updateProduct(idx, { live: c })} />
                      <span>{zh ? '发布上线' : 'Published'}</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <Switch checked={product.listed !== false} onCheckedChange={(c) => updateProduct(idx, { listed: c })} />
                      <span>{zh ? '在列表中展示' : 'Listed'}</span>
                    </label>
                    <label className="flex items-center gap-2">
                      <Switch checked={Boolean(product.isNew)} onCheckedChange={(c) => updateProduct(idx, { isNew: c })} />
                      <span className="inline-flex items-center gap-1">
                        <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                        {zh ? '显示橙色「新」字样' : 'Show orange “New”'}
                      </span>
                    </label>
                  </div>
                </CardContent>
              </Card>
            ))}

            <Button variant="outline" onClick={addProduct} className="w-full border-dashed">
              <Plus className="h-4 w-4" />
              <span>{zh ? '添加新产品' : 'Add product'}</span>
            </Button>
          </div>
        </TabsContent>

        {isAdmin && (
          <TabsContent value="releases" className="space-y-5">
            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">{zh ? '上传独立构建包 (JSON)' : 'Upload build artifact (JSON)'}</CardTitle>
                  <CardDescription>{zh ? '上传经审核的 Vite 构建产物（如 landings/argus/dist/argus.json）。' : 'Upload a reviewed Vite bundle artifact.'}</CardDescription>
                </CardHeader>
                <CardContent>
                  <input
                    type="file"
                    accept="application/json,.json"
                    disabled={releaseBusy}
                    onChange={(e) => handleJsonFile(e.target.files?.[0])}
                    className="block w-full text-xs text-[var(--dim)] file:mr-3 file:rounded-lg file:border file:border-[var(--line)] file:bg-[var(--panel)] file:px-3 file:py-1.5 file:text-xs file:font-medium file:text-[var(--ink)]"
                  />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">{zh ? '登记外部 HTTPS 沙箱页' : 'Register sandboxed HTTPS page'}</CardTitle>
                  <CardDescription>{zh ? '第三方落地页以独立沙箱 iframe 安全嵌入。' : 'Embed a third-party HTTPS page in a sandboxed iframe.'}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <Input value={uploadSlug} onChange={(e) => setUploadSlug(e.target.value)} placeholder="slug" />
                    <Input value={extVer} onChange={(e) => setExtVer(e.target.value)} placeholder="1.0.0" />
                  </div>
                  <div className="flex gap-2">
                    <Input value={extUrl} onChange={(e) => setExtUrl(e.target.value)} placeholder="https://example.com/landing" />
                    <Button
                      size="sm"
                      disabled={releaseBusy || !extUrl.trim()}
                      onClick={() =>
                        callLandingApi({
                          action: 'upload',
                          artifact: { api: 1, slug: uploadSlug.trim(), version: extVer.trim(), externalUrl: extUrl.trim() },
                        })
                      }
                    >
                      {zh ? '上传草稿' : 'Upload'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">{zh ? '版本历史与发布控制' : 'Release history'}</CardTitle>
              </CardHeader>
              <CardContent className="divide-y divide-[var(--line)]">
                {releases.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[var(--dim)]">{zh ? '尚未上传独立构建版本' : 'No landing releases yet'}</p>
                ) : (
                  releases.map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 py-3.5">
                      <div>
                        <div className="flex items-center gap-2 text-sm font-medium">
                          <span>{r.releaseKey}</span>
                          {r.retired && <Badge variant="secondary">{zh ? '已停用' : 'Retired'}</Badge>}
                          {r.publishAt && !r.retired && <Badge variant="success">{r.publishAt.slice(0, 16).replace('T', ' ')}</Badge>}
                        </div>
                        <div className="mt-0.5 text-xs text-[var(--dim)]">
                          {r.externalUrl ? r.externalUrl : r.source || r.createdAt.slice(0, 10)}
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Button asChild size="sm" variant="outline">
                          <a href={`/landing-preview/${r.id}`} target="_blank" rel="noopener noreferrer">
                            <span>{zh ? '预览' : 'Preview'}</span>
                            <ArrowUpRight className="h-3 w-3" />
                          </a>
                        </Button>
                        <Button size="sm" variant="primary" disabled={releaseBusy} onClick={() => callLandingApi({ action: 'publish', id: r.id })}>
                          {zh ? '立即发布' : 'Publish'}
                        </Button>
                        <Button size="sm" variant="outline" disabled={releaseBusy} onClick={() => callLandingApi({ action: 'restore', id: r.id })}>
                          <RotateCcw className="h-3 w-3" />
                          <span>{zh ? '恢复 CMS' : 'Restore CMS'}</span>
                        </Button>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
