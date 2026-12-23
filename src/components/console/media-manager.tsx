'use client'
import { useConfirm } from './controls'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  Copy,
  File,
  FileText,
  Film,
  Image as ImageIcon,
  Search,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { useSite } from '@/components/theme-provider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'

type MediaItem = {
  id: number
  filename: string
  alt: string
  mimeType: string
  filesize: number
  url: string
  createdAt: string
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function MediaManager() {
  const { locale } = useSite()
  const confirmDelete = useConfirm()
  const zh = locale.startsWith('zh')
  const [items, setItems] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<number | null>(null)
  const [busyId, setBusyId] = useState<number | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const load = useCallback(async (search = query) => {
    setLoading(true)
    setError(null)
    try {
      const qs = search.trim() ? `?q=${encodeURIComponent(search.trim())}` : ''
      const res = await fetch(`/api/console/media${qs}`, { cache: 'no-store' })
      if (!res.ok) throw new Error('Failed to load media')
      const data = (await res.json()) as { docs?: MediaItem[] }
      setItems(data.docs || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : zh ? '加载失败' : 'Failed to load')
    } finally {
      setLoading(false)
    }
  }, [query, zh])

  useEffect(() => {
    const timer = setTimeout(() => {
      void load(query)
    }, 180)
    return () => clearTimeout(timer)
  }, [query, load])

  async function uploadFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList)
    if (!files.length) return
    setUploading(true)
    setError(null)
    setUploadStatus(null)
    let okCount = 0
    const failed: string[] = []

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      setUploadStatus(
        zh
          ? `正在上传 (${i + 1}/${files.length})：${file.name}`
          : `Uploading (${i + 1}/${files.length}): ${file.name}`,
      )
      const form = new FormData()
      form.append('file', file)
      form.append('_payload', JSON.stringify({ alt: file.name.replace(/\.[^.]+$/, '') }))
      try {
        const res = await fetch('/api/media', { method: 'POST', body: form })
        if (!res.ok) {
          const payload = (await res.json().catch(() => null)) as { errors?: { message?: string }[]; error?: string } | null
          failed.push(`${file.name}: ${payload?.errors?.[0]?.message || payload?.error || res.status}`)
        } else {
          okCount += 1
        }
      } catch {
        failed.push(file.name)
      }
    }

    setUploading(false)
    if (failed.length) {
      setError(
        zh
          ? `部分文件上传失败（成功 ${okCount} 个）：${failed.join('；')}`
          : `Some uploads failed (${okCount} succeeded): ${failed.join('; ')}`,
      )
    }
    setUploadStatus(
      okCount > 0
        ? zh
          ? `已上传 ${okCount} 个媒体文件`
          : `Uploaded ${okCount} file${okCount > 1 ? 's' : ''}`
        : null,
    )
    await load(query)
  }

  async function copyUrl(item: MediaItem) {
    if (!item.url) return
    const full = item.url.startsWith('http') ? item.url : `${window.location.origin}${item.url}`
    try {
      await navigator.clipboard.writeText(full)
      setCopiedId(item.id)
      setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1800)
    } catch {
      setError(zh ? '复制链接失败' : 'Could not copy URL')
    }
  }

  async function removeItem(item: MediaItem) {
    const ok = await confirmDelete(
      zh ? `确认删除媒体文件 “${item.filename || item.id}”？` : `Delete media asset "${item.filename || item.id}"?`,
    )
    if (!ok) return
    setBusyId(item.id)
    setError(null)
    try {
      const res = await fetch('/api/console/media', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: item.id }),
      })
      if (!res.ok) throw new Error(zh ? '删除失败' : 'Delete failed')
      setItems((prev) => prev.filter((m) => m.id !== item.id))
    } catch (err) {
      setError(err instanceof Error ? err.message : zh ? '删除失败' : 'Delete failed')
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-[var(--c-fg)]">
            {zh ? '媒体库' : 'Media Library'}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--c-fg-muted)]">
            {zh
              ? '拖拽上传图片、PDF 与附件，一键复制 Markdown / HTML 引用地址。'
              : 'Drag and drop images, PDFs, or attachments and copy clean URLs in one click.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/console/records/collections/media" target="_blank" rel="noopener noreferrer">
              <span>{zh ? '底层媒体管理' : 'Payload Media'}</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </Button>
          <Button variant="primary" size="sm" disabled={uploading} onClick={() => fileInputRef.current?.click()}>
            <UploadCloud className="h-4 w-4" />
            <span>{zh ? '上传文件' : 'Upload Files'}</span>
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) {
                void uploadFiles(e.target.files)
                e.target.value = ''
              }
            }}
          />
        </div>
      </div>

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          if (e.dataTransfer.files?.length) {
            void uploadFiles(e.dataTransfer.files)
          }
        }}
        onClick={() => !uploading && fileInputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            fileInputRef.current?.click()
          }
        }}
        className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
          dragging
            ? 'border-[var(--accent)] bg-[var(--accent)]/8'
            : 'border-[var(--line)] bg-[var(--panel)]/45 hover:border-[var(--accent)]/60'
        }`}
      >
        <div className="mb-3 flex size-11 items-center justify-center rounded-xl bg-[var(--surface)] text-[var(--accent)] shadow-xs">
          <UploadCloud className="h-5 w-5" />
        </div>
        <p className="text-sm font-medium text-[var(--ink)]">
          {uploading
            ? uploadStatus || (zh ? '上传中...' : 'Uploading...')
            : zh
              ? '拖拽文件到此处，或点击选择多个文件上传'
              : 'Drop files here or click to select multiple files'}
        </p>
        <p className="mt-1 text-xs text-[var(--dim)]">
          {zh
            ? '支持 PNG / JPG / WebP / SVG / GIF / PDF / 视频等站点媒体格式'
            : 'Supports PNG, JPG, WebP, SVG, GIF, PDF, video, and document attachments'}
        </p>
      </div>

      {uploadStatus && !uploading && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
          {uploadStatus}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      {/* Search bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--dim)]" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={zh ? '按文件名、Alt 或类型搜索...' : 'Search filename, alt text, or MIME type...'}
            className="pl-9"
          />
        </div>
        <span className="text-xs text-[var(--dim)]">
          {zh ? `共 ${items.length} 个文件` : `${items.length} asset${items.length === 1 ? '' : 's'}`}
        </span>
      </div>

      {/* Media Grid */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="h-56 animate-pulse rounded-2xl border border-[var(--line)] bg-[var(--panel)]" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <ImageIcon className="mb-3 h-8 w-8 text-[var(--dim)]/60" />
            <p className="text-sm font-medium text-[var(--ink)]">
              {zh ? '暂无匹配的媒体文件' : 'No media assets found'}
            </p>
            <p className="mt-1 text-xs text-[var(--dim)]">
              {zh ? '拖拽任意图片或 PDF 到上方区域即可上传。' : 'Drop an image or PDF above to upload your first file.'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {items.map((item) => {
            const isImage = item.mimeType.startsWith('image/') && Boolean(item.url)
            const isVideo = item.mimeType.startsWith('video/')
            const isPdf = item.mimeType === 'application/pdf'
            return (
              <Card key={item.id} className="group overflow-hidden">
                <div className="relative flex aspect-[16/10] items-center justify-center overflow-hidden border-b border-[var(--line)] bg-[var(--panel)]">
                  {isImage ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.url}
                      alt={item.alt || item.filename}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-[var(--dim)]">
                      {isVideo ? (
                        <Film className="h-8 w-8" />
                      ) : isPdf ? (
                        <FileText className="h-8 w-8" />
                      ) : (
                        <File className="h-8 w-8" />
                      )}
                      <Badge variant="outline" className="text-[10px] uppercase">
                        {item.mimeType.split('/')[1] || 'file'}
                      </Badge>
                    </div>
                  )}
                </div>
                <CardContent className="space-y-3 p-3.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--ink)]" title={item.filename}>
                      {item.filename || `#${item.id}`}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[var(--dim)]" title={item.alt}>
                      {item.alt || (zh ? '未填写 Alt 说明' : 'No alt text')}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[var(--dim)]">
                    <span>{formatBytes(item.filesize)}</span>
                    <span>{new Date(item.createdAt).toLocaleDateString(zh ? 'zh-CN' : 'en-US')}</span>
                  </div>
                  <div className="flex items-center gap-1.5 pt-1">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 flex-1 text-xs"
                      onClick={() => void copyUrl(item)}
                      disabled={!item.url}
                    >
                      {copiedId === item.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                          <span>{zh ? '已复制' : 'Copied'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>{zh ? '复制链接' : 'Copy URL'}</span>
                        </>
                      )}
                    </Button>
                    {item.url && (
                      <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                        <a href={item.url} target="_blank" rel="noopener noreferrer" title={zh ? '在新标签页打开' : 'Open file'}>
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-red-500 hover:bg-red-500/10 hover:text-red-600"
                      disabled={busyId === item.id}
                      onClick={() => void removeItem(item)}
                      title={zh ? '删除' : 'Delete'}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
