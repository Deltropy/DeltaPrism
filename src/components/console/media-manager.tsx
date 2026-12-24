'use client'
import { useCallback,useEffect,useRef,useState } from 'react'
import { Search,UploadCloud } from 'lucide-react'
import { useSite } from '../theme-provider'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { MediaTools,type MediaItem } from './media-tools'
import { MediaGrid } from './media-grid'

export function MediaManager() {
  const { locale } = useSite()
  const zh = locale.startsWith('zh')
  const [items, setItems] = useState<MediaItem[]>([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [uploadStatus, setUploadStatus] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [folder,setFolder]=useState('*')
  const [selected,select]=useState<number[]>([])
  const [scanned,setScanned]=useState(false)
  const [unused,setUnused]=useState(false)
  const fileInputRef=useRef<HTMLInputElement>(null)
  const rows=items.filter(m=>(folder==='*'||folder===m.directory)&&(!unused||m.references?.length===0)&&
    [m.filename,m.alt,m.mimeType,m.directory].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  function choose(path:string){setFolder(path);select([]);setQuery('');setUnused(false)}
  const request=useRef(0)
  const load=useCallback(async(scan=false)=>{
    const current=++request.current
    if(scan)setError(null)
    setLoading(true)
    select([])
    try{
      const res=await fetch('/api/console/media'+(scan?'?scan=1':''),{cache:'no-store'})
      if(!res.ok)throw Error()
      const response=await res.json()
      if(request.current!==current)return
      setItems(response.docs)
      setScanned(scan)
      if(!scan)setUnused(false)
    }catch{
      if(request.current!==current)return
      setError(zh?'加载媒体或扫描失败，请重试。':'Could not load or scan media. Try again.')
      setScanned(false);setUnused(false);setItems([])
    }finally{if(current===request.current)setLoading(false)}
  },[zh])
  useEffect(()=>{void load()},[load])

  async function uploadFiles(fileList: FileList | File[]) {
    const files = Array.from(fileList)
    if (!files.length || uploading || loading) return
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
      form.append('_payload', JSON.stringify({ directory:folder==='*'?'':folder, alt: file.name.replace(/\.[^.]+$/, '') }))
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
    setUploadStatus(okCount ? (zh ? '已上传 '+okCount+' 个媒体文件' : 'Uploaded · '+okCount) : null)
    await load(false)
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
              ? '按目录整理附件，查看图片格式与站内引用。'
              : 'Organize uploads, review image formats and check where files are used.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="primary" size="sm" disabled={uploading||loading} onClick={() => fileInputRef.current?.click()}>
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

      <MediaTools all={items} rows={rows} folder={folder} choose={choose} selected={selected} select={select}
        scan={scanned} refresh={load} busy={loading||uploading} zh={zh} unused={unused} filter={value=>{select([]);setUnused(value)}}/>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--dim)]" />
          <Input
            value={query}
            onChange={(e) => {select([]);setQuery(e.target.value)}}
            placeholder={zh ? '按文件名、Alt 或类型搜索...' : 'Search filename, alt text, or MIME type...'}
            className="pl-9"
          />
        </div>
        <span className="text-xs text-[var(--dim)]">
          {zh ? `共 ${rows.length} 个文件` : `${rows.length} asset${rows.length === 1 ? '' : 's'}`}
        </span>
      </div>

      {/* Media Grid */}
      <MediaGrid items={rows} loading={loading} zh={zh} selected={selected} select={select} setError={setError} refresh={()=>load(scanned)}/>
    </div>
  )
}
