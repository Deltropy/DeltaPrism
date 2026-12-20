'use client'

import React, { useRef, useState } from 'react'
import { Upload, X } from 'lucide-react'

interface ImportResult {
  ok?: boolean
  error?: string
  settingsRestored?: boolean
  summary?: Record<string, { created: number; updated: number; skipped: number; errors: number }>
}

export function BackupRestore({ zh }: { zh: boolean }) {
  const [open, setOpen] = useState(false)
  const [strategy, setStrategy] = useState<'skip' | 'overwrite'>('skip')
  const [restoreSettings, setRestoreSettings] = useState(true)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<ImportResult | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleRestore = async () => {
    const file = fileRef.current?.files?.[0]
    if (!file) {
      setResult({ error: zh ? '请先选择导出的 JSON 备份文件。' : 'Select a JSON backup file first.' })
      return
    }
    setBusy(true)
    setResult(null)
    try {
      const text = await file.text()
      const backup = JSON.parse(text)
      const res = await fetch('/api/admin/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ strategy, restoreSettings, backup }),
      })
      const data = (await res.json()) as ImportResult
      setResult(data)
    } catch {
      setResult({ error: zh ? '备份文件格式无效，无法解析 JSON。' : 'Invalid JSON backup file.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="dp-btn">
        <Upload size={15} />
        <span>{zh ? '恢复备份' : 'Restore Backup'}</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={zh ? '恢复整站备份' : 'Restore Site Backup'}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'rgba(0,0,0,0.45)',
            padding: 16,
          }}
          onClick={() => setOpen(false)}
        >
          <div
            style={{
              width: '100%',
              maxWidth: 480,
              borderRadius: 16,
              background: 'var(--theme-elevation-0, #fff)',
              border: '1px solid var(--theme-elevation-200, #e2e8f0)',
              padding: 24,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
              <strong style={{ fontSize: 16 }}>{zh ? '从 JSON 备份恢复' : 'Restore from JSON Backup'}</strong>
              <button type="button" onClick={() => setOpen(false)} aria-label="Close" className="dp-btn">
                <X size={15} />
              </button>
            </div>

            <div style={{ display: 'grid', gap: 12, fontSize: 13 }}>
              <input ref={fileRef} type="file" accept="application/json,.json" />

              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>{zh ? '冲突策略：' : 'On conflict:'}</span>
                <select
                  value={strategy}
                  onChange={(e) => setStrategy(e.target.value as 'skip' | 'overwrite')}
                  style={{ padding: '4px 8px', borderRadius: 6 }}
                >
                  <option value="skip">{zh ? '跳过已存在记录' : 'Skip existing records'}</option>
                  <option value="overwrite">{zh ? '覆盖已存在记录' : 'Overwrite existing records'}</option>
                </select>
              </label>

              <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={restoreSettings}
                  onChange={(e) => setRestoreSettings(e.target.checked)}
                />
                <span>{zh ? '同步恢复站点设置（SiteSettings）' : 'Also restore Site Settings'}</span>
              </label>

              <button
                type="button"
                disabled={busy}
                onClick={handleRestore}
                className="dp-btn dp-btn-primary"
                style={{ justifyContent: 'center', marginTop: 4 }}
              >
                {busy ? (zh ? '恢复中…' : 'Restoring…') : zh ? '开始恢复' : 'Start Restore'}
              </button>

              {result?.error && <p style={{ color: '#dc2626', margin: 0 }}>{result.error}</p>}

              {result?.ok && result.summary && (
                <div style={{ fontSize: 12, lineHeight: 1.7 }}>
                  <strong>{zh ? '恢复完成：' : 'Restore complete:'}</strong>
                  {Object.entries(result.summary).map(([col, s]) => (
                    <div key={col}>
                      <code>{col}</code>: +{s.created} / ~{s.updated} / ↷{s.skipped}
                      {s.errors > 0 ? ` / !${s.errors}` : ''}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
