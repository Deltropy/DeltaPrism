import { useEffect, useState } from 'react'
import { ChevronDown, RefreshCw, RotateCcw } from 'lucide-react'
import type { PushPayload } from '@/lib/push'
import type { WebhookDelivery } from '@/payload-types'
import { Button } from '../ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card'
import { Option, OptionSelect } from './controls'

type Delivery = Omit<WebhookDelivery,'snapshot'|'targetDigest'|'hookId'|'updatedAt'|'event'> & {
  event:PushPayload; retriedBy?:number
}
type History = {items:Delivery[]; totalPages:number; total:number}
const endpoint='/api/console/deliveries'
const selectStyle='rounded-lg border border-[var(--c-hairline)] px-3 py-1.5 text-xs'
const detailStyle='mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-[var(--c-muted)] p-3 text-xs'

export function DeliveryHistory({zh}:{zh:boolean}) {
  const [event,setEvent]=useState('all')
  const [state,setState]=useState('all')
  const [page,setPage]=useState(1)
  const [refresh,setRefresh]=useState(0)
  const [result,setResult]=useState<History>()
  const [error,setError]=useState(false)
  const [busy,setBusy]=useState<number>()
  const [notice,setNotice]=useState('')
  const t=(cn:string,en:string)=>zh?cn:en
  const events:Record<string,string>={
    all:t('全部事件','All events'),'post.published':t('文章发布','Post published'),
    'announcement.published':t('公告发布','Announcement published'),
  }
  const states:Record<string,string>={
    all:t('全部状态','All states'),success:t('成功','Delivered'),failed:t('失败','Failed'),pending:t('处理中','Pending'),
  }
  const messages:Record<string,string>={
    success:t('重放成功','Replay delivered'),failed:t('再次投递失败，请查看新记录','Replay failed. Check the new attempt.'),
    duplicate:t('该记录已重放','Already replayed'),changed:t('通道已变更、停用或移除','Channel changed, disabled or removed'),
    unavailable:t('只能重放失败记录','Only failed deliveries can be replayed'),
    timeout:t('请求超时','Request timed out'),network:t('网络连接失败','Network failure'),
    address:t('地址不可用或解析失败','Address blocked or unresolved'),
  }
  useEffect(()=>{
    const controller=new AbortController()
    setResult(undefined)
    setError(false)
    const params=new URLSearchParams({event,state,page:String(page)})
    fetch(endpoint+'?'+params,{signal:controller.signal,cache:'no-store'})
      .then(async response=>{
        if(!response.ok) throw Error()
        const data:History=await response.json()
        if(controller.signal.aborted)return
        if(page>1 && !data.items.length)setPage(1)
        else setResult(data)
      }).catch(()=>{if(!controller.signal.aborted)setError(true)})
    return ()=>controller.abort()
  },[page,event,state,refresh])

  async function retry(id:number){
    setBusy(id)
    setNotice('')
    try{
      const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id})})
      const {result}=await response.json()
      if(!messages[result])throw Error()
      setNotice('#'+id+' · '+messages[result])
    }catch{setNotice(t('未能确认重放结果，请刷新记录','Replay unconfirmed. Refresh the history.'))}
    finally{setBusy(undefined);setRefresh(n=>n+1)}
  }

  return <Card>
    <CardHeader>
      <CardTitle>{t('投递历史','Delivery history')} {result && '· '+result.total}</CardTitle>
      <div className="flex flex-wrap items-center gap-2 pt-2">
        <OptionSelect value={event} className={selectStyle} onValueChange={v=>{setEvent(v);setPage(1)}}>
          {Object.entries(events).map(([v,name])=><Option key={v} value={v}>{name}</Option>)}
        </OptionSelect>
        <OptionSelect value={state} className={selectStyle} onValueChange={v=>{setState(v);setPage(1)}}>
          {Object.entries(states).map(([v,name])=><Option key={v} value={v}>{name}</Option>)}
        </OptionSelect>
        <Button size="sm" variant="ghost" onClick={()=>setRefresh(n=>n+1)}><RefreshCw size={14}/>{t('刷新','Refresh')}</Button>
      </div>
    </CardHeader>
    <CardContent className="space-y-2 text-sm">
      {notice && <p role="status">{notice}</p>}
      {error ? <p role="alert">{t('读取投递历史失败，请检查数据库迁移。','Cannot load history. Check the database migration.')}</p>
        : !result ? <p>{t('加载中…','Loading…')}</p>
        : !result.items.length && <p>{t('暂无符合条件的投递记录','No matching deliveries')}</p>}
      {result?.items.map(row=><details key={row.id} className="group rounded-xl border border-[var(--c-hairline)]">
        <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-3">
          <ChevronDown size={15} className="group-open:rotate-180"/>
          <div className="min-w-0 flex-1 basis-44">
            <div className="truncate font-medium">#{row.id} · {row.hookName} · {row.event.title}</div>
            <div className="text-xs text-[var(--c-fg-secondary)]">{events[row.event.event]} · {new Date(row.createdAt).toLocaleString(zh?'zh-CN':'en-US')}</div>
          </div>
          <span className="text-xs tabular-nums">{row.elapsedMs!=null && row.elapsedMs+' ms'}</span>
          <span className={row.state==='failed'?'text-[var(--c-danger)]':'font-medium'}>
            {states[row.state]} {row.httpStatus || messages[row.failure || '']}
          </span>
        </summary>
        <div className="space-y-3 px-4 pb-4">
          <div>{row.channel} · {row.event.event}
            {row.retryOf && ' · '+t('重放自','Retry of')+' #'+row.retryOf}
            {row.retriedBy && ' · '+t('重放记录','Retried as')+' #'+row.retriedBy}
          </div>
          <div>{t('请求摘要','Request summary')}<pre className={detailStyle}>{JSON.stringify(row.event,null,2)}</pre></div>
          <div>{t('响应正文','Response body')}<pre className={detailStyle}>{row.responseText || '—'}</pre></div>
          {row.state==='failed' && !row.retriedBy && <Button variant="secondary" disabled={busy!==undefined} onClick={()=>retry(row.id)}>
            <RotateCcw size={14}/>{busy===row.id?t('重放中…','Replaying…'):t('重放失败投递','Replay failed delivery')}
          </Button>}
        </div>
      </details>)}
      {result && result.totalPages>1 && <div className="flex items-center justify-end gap-3 pt-2">
        <Button variant="secondary" size="sm" disabled={page===1} onClick={()=>setPage(page-1)}>{t('上一页','Previous')}</Button>
        {page} / {result.totalPages}
        <Button variant="secondary" size="sm" disabled={page===result.totalPages} onClick={()=>setPage(page+1)}>{t('下一页','Next')}</Button>
      </div>}
    </CardContent>
  </Card>
}
