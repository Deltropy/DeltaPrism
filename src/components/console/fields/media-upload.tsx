'use client'

import { TextField, useLocale, useTranslation } from '@payloadcms/ui'
import { CheckCircle2, Loader2, UploadCloud, XCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useRef, useState, type ComponentProps } from 'react'
import { uploadError } from '@/lib/media-upload'
import './media-upload.css'

export function MediaAlt(props: ComponentProps<typeof TextField>) {
  return <TextField {...props} field={{ ...props.field, required: false }} />
}

type RowState = 'pending' | 'uploading' | 'done' | 'failed'
type Row = { file: File; state: RowState; error?: string; id?: number }

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function MediaUpload() {
  const { code } = useLocale()
  const { i18n } = useTranslation()
  const zh = (i18n?.language || 'zh').startsWith('zh')
  const t = (cn: string, en: string) => (zh ? cn : en)
  const router = useRouter()
  const input = useRef<HTMLInputElement>(null)
  const [rows, setRows] = useState<Row[]>([])
  const [drag, setDrag] = useState(false)
  const [busy, setBusy] = useState(false)

  async function run(batch: Row[]) {
    if (busy || !batch.length) return
    setBusy(true)
    const next = [...batch]
    setRows([...next])
    let changed = false
    // Serialize writes so same-name files use Payload's collision handling.
    for (const [i, row] of batch.entries()) {
      if (row.state !== 'pending') continue
      const file = row.file
      next[i] = { file, state: 'uploading' }
      setRows([...next])
      try {
        if (!file.size) throw Error(t('空文件或文件夹，请选择有内容的文件', 'Empty file or folder'))
        const body = new FormData()
        body.set('file', file)
        body.set('_payload', '{}')
        const res = await fetch('/api/media?locale=' + encodeURIComponent(code), { method: 'POST', body })
        const result = await res.json().catch(() => null)
        if (!res.ok || !result?.doc?.id) throw Error(uploadError(res.status, result))
        next[i] = { file, state: 'done', id: result.doc.id }
        changed = true
      } catch (e) {
        next[i] = {
          file,
          state: 'failed',
          error: e instanceof TypeError ? t('网络异常，请检查连接', 'Network error') : (e as Error).message,
        }
      }
      setRows([...next])
    }
    setBusy(false)
    if (changed) router.refresh()
  }

  function add(files: FileList | null) {
    if (!files?.length) return
    void run([...rows.filter(r => r.state === 'failed'), ...Array.from(files, file => ({ file, state: 'pending' as const }))])
  }

  const stateLabel = (state: RowState) => {
    if (state === 'pending') return t('等待中', 'Pending')
    if (state === 'uploading') return t('上传中…', 'Uploading…')
    if (state === 'done') return t('已完成', 'Done')
    return t('失败', 'Failed')
  }

  return (
    <section className="dp-media" aria-label={t('批量上传媒体', 'Batch media upload')}>
      <input
        hidden
        ref={input}
        type="file"
        multiple
        onChange={event => {
          add(event.target.files)
          event.target.value = ''
        }}
      />
      <button
        type="button"
        className="dp-drop"
        data-drag={drag ? 'true' : 'false'}
        aria-disabled={busy}
        onClick={() => { if (!busy) input.current?.click() }}
        onDragOver={e => {
          e.preventDefault()
          e.dataTransfer.dropEffect = busy ? 'none' : 'copy'
          setDrag(!busy)
        }}
        onDragLeave={() => setDrag(false)}
        onDrop={e => {
          e.preventDefault()
          e.stopPropagation()
          setDrag(false)
          add(e.dataTransfer.files)
        }}
      >
        <span className="dp-drop-icon" aria-hidden="true">
          {busy ? <Loader2 size={20} className="dp-spin" /> : <UploadCloud size={20} />}
        </span>
        <div className="dp-drop-copy">
          <strong>{busy ? t('正在上传文件…', 'Uploading files…') : t('拖入文件到此处，或点击批量选择', 'Drop files here or click to browse')}</strong>
          <small>{t('支持图片、音视频、PDF、文档与压缩包（上传后公开可访问）', 'Images, media, PDFs, documents, and archives (publicly accessible)')}</small>
        </div>
      </button>

      {!!rows.length && (
        <div className="dp-queue-box">
          <div className="dp-queue">
            <span role="status">
              {t(`已完成 ${rows.filter(r => r.id).length} / ${rows.length}`, `Uploaded ${rows.filter(r => r.id).length} / ${rows.length}`)}
            </span>
            {!busy && (
              <button type="button" className="dp-queue-clear" onClick={() => setRows([])}>
                {t('清空', 'Clear')}
              </button>
            )}
          </div>
          <ul>
            {rows.map((row, i) => (
              <li key={i} data-state={row.state}>
                <span className="dp-file-meta">
                  <strong className="dp-file-name">{row.file.name}</strong>
                  <small>{formatBytes(row.file.size)}</small>
                </span>
                <span className="dp-file-status">
                  {row.state === 'done' && <CheckCircle2 size={14} />}
                  {row.state === 'failed' && <XCircle size={14} />}
                  {row.state === 'uploading' && <Loader2 size={14} className="dp-spin" />}
                  {row.id ? (
                    <a href={'/console/records/collections/media/' + row.id + '?locale=' + code}>{t('编辑', 'Edit')}</a>
                  ) : (
                    <span>{row.error || stateLabel(row.state)}</span>
                  )}
                  {row.state === 'failed' && !busy && (
                    <button
                      type="button"
                      onClick={() => run(rows.map(r => (r === row ? { file: r.file, state: 'pending' } : r)))}
                    >
                      {t('重试', 'Retry')}
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
