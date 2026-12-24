import { useState,useEffect } from 'react'
import { RefreshCw } from 'lucide-react'
import { Card } from '../../ui/card'
import { Input } from '../../ui/input'
import { Button } from '../../ui/button'
import { Option,OptionSelect } from '../controls'
import { menu,muted,request,useText } from './shared'

type Event={id:number;actor:number|null;action:string;target:string;outcome:string;token:number|null;time:string}
type Page={items:Event[];more:boolean}
export function Events(){
  const t=useText()
  const [page,setPage]=useState(1)
  const [query,search]=useState('')
  const [filter,setFilter]=useState('')
  const [revision,refresh]=useState(0)
  const [result,setResult]=useState<Page>()
  const [error,setError]=useState(false)
  const labels:Record<string,string>={all:t('全部结果','All outcomes'),success:t('成功','Success'),failure:t('失败','Failed'),denied:t('拒绝','Denied')}
  useEffect(()=>{
    let active=true
    setResult(undefined);setError(false)
    const timer=setTimeout(()=>{
      const params=new URLSearchParams({audit:'1',q:query,page:String(page),outcome:filter})
      request<Page>('?'+params).then(p=>{if(active)setResult(p)}).catch(()=>{if(active)setError(true)})
    },200)
    return ()=>{active=false;clearTimeout(timer)}
  },[page,query,filter,revision])
  return <Card className="space-y-3 p-5">
    <div className="flex flex-wrap gap-2">
      <Input value={query} className="max-w-72" placeholder={t('搜索操作、账号或记录 ID','Search action, user or record ID')} onChange={e=>{search(e.target.value);setPage(1)}}/>
      <OptionSelect className={menu} value={filter||'all'} onValueChange={v=>{setFilter(v==='all'?'':v);setPage(1)}}>
        {Object.entries(labels).map(([v,name])=><Option key={v} value={v}>{name}</Option>)}
      </OptionSelect>
      <Button className="ml-auto" variant="outline" onClick={()=>refresh(r=>r+1)}><RefreshCw size={14}/>{t('刷新','Refresh')}</Button>
    </div>
    {!result?<p role="status">{error?t('加载失败，请重试。','Could not load events.'):t('加载中…','Loading…')}</p>:
      !result.items.length?<p className={muted}>{t('暂无匹配记录','No matching events')}</p>:
      result.items.map(row=><div key={row.id} className="flex flex-wrap items-center gap-3 border-t border-[var(--line)] pt-3">
        <time className={muted}>{new Date(row.time).toLocaleString()}</time>
        <div className="min-w-0 flex-auto">
          <code className="break-all text-sm">{row.action} {row.target}</code>
          <p className={muted}>{row.actor?t('账号 #','Account #')+row.actor:t('未认证','Unauthenticated')}{row.token?' · PAT #'+row.token:''}</p>
        </div>
        <span className={'rounded-md bg-[var(--panel)] px-2 py-1 text-xs '+(row.outcome==='success'?'text-[var(--c-reused)]':'text-[var(--c-danger)]')}>{labels[row.outcome]}</span>
      </div>)}
    <div className="flex items-center justify-end gap-3 text-xs">
      <Button size="sm" variant="outline" disabled={page<=1} onClick={()=>setPage(page-1)}>{t('上一页','Previous')}</Button>{page}
      <Button size="sm" variant="outline" disabled={!result?.more} onClick={()=>setPage(page+1)}>{t('下一页','Next')}</Button>
    </div>
  </Card>
}
