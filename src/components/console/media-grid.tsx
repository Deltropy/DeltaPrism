'use client'
import { useState } from 'react'
import { ArrowUpRight,Check,Copy,File,FileText,Film,Image as ImageIcon,Trash2 } from 'lucide-react'
import { Badge } from '../ui/badge'
import { Button } from '../ui/button'
import { Card,CardContent } from '../ui/card'
import { useConfirm } from './controls'
import type { MediaItem } from './media-tools'

function formatBytes(bytes: number): string {
  if (!bytes || bytes < 1024) return `${bytes || 0} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}

export function MediaGrid({items,loading,zh,selected,select,setError,refresh}:{
  items:MediaItem[];loading:boolean;zh:boolean;selected:number[];select:(ids:number[])=>void
  setError:(message:string|null)=>void;refresh:()=>Promise<void>
}){
  const confirmDelete=useConfirm()
  const [copiedId,setCopiedId]=useState<number|null>(null)
  const [busyId,setBusyId]=useState<number|null>(null)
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
      if(res.status===409)throw Error((zh?'文件仍在使用 · ':'')+(await res.json()).error)
      if (!res.ok) throw new Error(zh ? '删除失败' : 'Delete failed')
      await refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : zh ? '删除失败' : 'Delete failed')
    } finally {
      setBusyId(null)
    }
  }

  return <>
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
                      src={item.variants.find(v=>v.format==='webp')?.url || item.url}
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
                  <label className="flex items-center gap-2 text-xs text-[var(--dim)]">
                    <input type="checkbox" aria-label={item.filename} checked={selected.includes(item.id)}
                      disabled={selected.length>=100&&!selected.includes(item.id)}
                      onChange={e=>select(e.target.checked?[...selected,item.id]:selected.filter(id=>id!==item.id))}/>
                    <span className="truncate">{item.directory || (zh?'根目录':'Root')}</span>
                  </label>
                  {item.references && <details className="text-xs">
                    <summary className="cursor-pointer">{item.references.length?(zh?'引用位置 · ':'References · ')+item.references.length:(zh?'未发现站内引用':'No internal references')}</summary>
                    {item.references.map(ref=><p className="mt-1 text-[var(--dim)]" key={ref}>{ref}</p>)}
                  </details>}
                  {!!item.variants.length && <div className="flex flex-wrap gap-3 text-xs">
                    {item.variants.map(v=><a key={v.format} href={v.url} className="hover:underline" target="_blank" rel="noopener noreferrer">
                      {v.format.toUpperCase()} · {formatBytes(v.bytes)} ↗</a>)}
                  </div>}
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
                      disabled={busyId === item.id || !!item.references?.length}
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
  </>
}
