'use client'
import { useState,useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft,Plus } from 'lucide-react'
import type { BulkCollection,BulkResult } from '@/lib/bulk'
import { useSite } from '../theme-provider'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { Card } from '../ui/card'
import { Option,OptionSelect,useConfirm } from './controls'
import { actions,labels } from './library-actions'

type Row={id:number;title:string;status:string;date:string;info:string}
const menu='h-9 rounded-md border border-[var(--c-hairline)] px-3 text-sm'
export function LibraryList({collection,rows,members}:{
  collection:BulkCollection;rows:Row[];members:{id:number;name:string}[]
}){
  const zh=useSite().locale.startsWith('zh')
  const t=(cn:string,en:string)=>zh?cn:en
  const confirm=useConfirm()
  const router=useRouter()
  const [busy,start]=useTransition()
  const [query,search]=useState('')
  const [selected,select]=useState<number[]>([])
  const [page,setPage]=useState(1)
  const [choice,choose]=useState('0')
  const [value,setValue]=useState('')
  const [notice,setNotice]=useState('')
  const options=actions(collection,zh)
  const action=options[Number(choice)]
  const deleting=action.key==='delete'
  const authors=action.key.toLowerCase().endsWith('authors')
  const tags=action.key.toLowerCase().endsWith('tags')
  const input=!deleting && action.value===undefined
  const matches=rows.filter(r=>[r.id,r.title,r.info,r.status].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const pages=Math.max(1,Math.ceil(matches.length/25))
  const current=Math.min(page,pages)
  const visible=matches.slice((current-1)*25,current*25)
  const base='/console/fields/collections/'+collection+'/'
  const create=collection==='posts'?'/console/posts/new':collection==='moments'?'/console/moments':collection==='media'?'/console/media':base+'create'
  const ids=value.split(/[,，]/).map(s=>s.trim()).filter(Boolean)
  const n=selected.length
  async function apply(){
    if(!await confirm(action.label+' · '+n+t(' 条记录，确认继续？',' records. Continue?'),action.label))return
    const arg=action.value ?? (authors?ids.map(Number):tags?ids:value.trim())
    start(async()=>{
      setNotice('')
      try{
        const res=await fetch('/api/console/bulk',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({collection,ids:selected,action:deleting?'delete':'update',data:deleting?undefined:{[action.key]:arg}})})
        const result:BulkResult & {error?:string}=await res.json()
        if(!res.ok)throw Error(result.error || res.statusText)
        setNotice(t('成功 ','Succeeded ')+result.succeeded+t(' · 跳过 ',' · Skipped ')+result.skipped+
          t(' · 失败 ',' · Failed ')+result.errors.length+' '+result.errors.map(e=>'#'+e.id+' '+e.message).join(' · '))
        select(result.errors.map(e=>e.id))
        router.refresh()
      }catch(e){setNotice(e instanceof Error?e.message:t('操作失败','Operation failed'))}
    })
  }
  return <section className="space-y-4 text-sm" inert={busy}>
    <Link href="/console/library" className="inline-flex items-center gap-2 text-[var(--c-fg-muted)]"><ArrowLeft size={14}/>{t('内容与批量管理','Library & bulk')}</Link>
    <div className="flex items-center justify-between">
      <h2 className="text-xl font-semibold capitalize">{t(labels[collection],collection)} · {matches.length}</h2>
      <Button asChild><Link href={create}><Plus size={14}/>{t('新建','Create')}</Link></Button>
    </div>
    <Card className="p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Input className="max-w-64" placeholder={t('搜索标题、状态或 ID','Search by title, status or ID')} value={query}
          onChange={e=>{search(e.target.value);setPage(1);select([])}}/>
        <Button variant="outline" onClick={()=>select([...new Set([...selected,...visible.map(r=>r.id)])].slice(0,100))}>{t('选择本页','Select page')}</Button>
        <Button variant="outline" onClick={()=>select(matches.slice(0,100).map(r=>r.id))}>{matches.length>100?t('选择前 100 条','First 100'):t('全选结果','Select matches')}</Button>
        <Button variant="ghost" onClick={()=>select([])}>{t('清空','Clear')} · {n}/100</Button>
      </div>
      {n>0 && <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-[var(--c-muted)] p-3">
        <OptionSelect className={menu} value={choice} onValueChange={v=>{choose(v);setValue('')}}>
          {options.map((a,i)=><Option key={i} value={String(i)}>{a.label}</Option>)}
        </OptionSelect>
        {authors?<div className="flex max-h-32 flex-wrap gap-2 overflow-auto">
          {members.map(m=><label key={m.id}><input type="checkbox" checked={ids.includes(String(m.id))}
            onChange={e=>setValue((e.target.checked?[...ids,m.id]:ids.filter(s=>s!==String(m.id))).join(','))}/> {m.name}</label>)}
          {!members.length && t('请先新增成员','Add a member first')}
        </div>:input && <Input className="max-w-60" value={value} onChange={e=>setValue(e.target.value)}
          placeholder={tags?t('标签用逗号分隔','Comma-separated tags'):action.label}/>}
        <Button className="ml-auto" variant={deleting?'destructive':'default'} disabled={input&&!ids.length} onClick={apply}>{t('应用','Apply')} · {n}</Button>
      </div>}
      <p role="status" className="my-2 break-words text-xs">{busy?t('处理中…','Working…'):notice}</p>
      {visible.map(r=><div key={r.id} className="flex items-center gap-3 border-t border-[var(--c-hairline)] py-3">
        <input aria-label={r.title} type="checkbox" checked={selected.includes(r.id)} disabled={n>=100&&!selected.includes(r.id)}
          onChange={e=>select(e.target.checked?[...selected,r.id]:selected.filter(id=>id!==r.id))}/>
        <div className="min-w-0 flex-1">
          <Link className="block truncate font-medium hover:underline" href={collection==='posts'?'/console/posts/'+r.id:collection==='moments'?'/console/moments?edit='+r.id:base+r.id}>{r.title}</Link>
          <div className="truncate text-xs text-[var(--c-fg-muted)]">#{r.id} · {r.info} {r.status} · {r.date}</div>
        </div>
        <Link className="text-xs hover:underline" href={base+r.id}>{['posts','pages','studies'].includes(collection)?t('字段与版本','Fields & versions'):t('编辑','Edit')}</Link>
      </div>)}
      {!matches.length && <p className="p-6 text-center">{t('暂无记录','No records')}</p>}
      {pages>1 && <div className="flex items-center justify-end gap-3 pt-2">
        <Button variant="outline" disabled={current===1} onClick={()=>setPage(current-1)}>{t('上一页','Previous')}</Button>
        {current}/{pages}
        <Button variant="outline" disabled={current===pages} onClick={()=>setPage(current+1)}>{t('下一页','Next')}</Button>
      </div>}
    </Card>
  </section>
}
