'use client'
import { useConfirm } from './controls'

import React, { useCallback, useEffect, useState } from 'react'
import { ArrowUpRight, Eye, EyeOff, Pin, Pencil, Trash2 } from 'lucide-react'
import { useSite } from '@/components/theme-provider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { MomentComposer, type MomentRow } from './moment-composer'

export function MomentsManager() {
  const { locale } = useSite()
  const confirmDelete = useConfirm()
  const zh = locale.startsWith('zh')

  const [rows, setRows] = useState<MomentRow[]>([])
  const [loading, setLoading] = useState(true)
  const [editing,setEditing]=useState<MomentRow>()
  const [revision,setRevision]=useState(0)

  const load = useCallback(async () => {
    setLoading(true)
    const res = await fetch('/api/console/moments')
    const data = await res.json().catch(() => ({ docs: [] }))
    setRows(Array.isArray(data.docs) ? data.docs : [])
    const edit=new URLSearchParams(location.search).get('edit')
    if(edit && Array.isArray(data.docs)){
      setEditing(data.docs.find((r:MomentRow)=>String(r.id)===edit))
      window.history.replaceState(null,'',location.pathname)
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
  }, [load])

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

      <div hidden={!!editing}>
        <MomentComposer key={revision} zh={zh} finish={()=>{setRevision(n=>n+1);void load()}}/>
      </div>
      {editing && <MomentComposer key={editing.id} item={editing} zh={zh}
        finish={saved=>{setEditing(undefined);if(saved)void load()}}/>}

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
                  <Button variant="ghost" size="icon" aria-label={zh?'编辑动态':'Edit moment'} disabled={!!editing}
                    onClick={()=>{setEditing(item);document.querySelector('main')?.scrollTo({top:0})}}>
                    <Pencil size={15}/>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title={item.pinned ? (zh ? '取消置顶' : 'Unpin') : zh ? '置顶' : 'Pin'}
                    disabled={editing?.id===item.id} onClick={() => patchMoment(item.id, { pinned: !item.pinned })}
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
                    disabled={editing?.id===item.id} onClick={() => deleteMoment(item.id)}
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
