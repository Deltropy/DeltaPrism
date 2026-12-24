import { useState } from 'react'
import { Button } from '../../ui/button'
import { Card,CardTitle } from '../../ui/card'
import { Input } from '../../ui/input'
import { useConfirm } from '../controls'
import { muted,request,useLabels,type Catalog,type Run } from './shared'

export function Groups({data,run,reload}:{data:Catalog;run:Run;reload:()=>Promise<void>}){
  const {t}=useLabels()
  const confirm=useConfirm()
  const [id,setId]=useState<number>()
  const [name,setName]=useState('')
  const [selected,setSelected]=useState<number[]>([])
  const [query,setQuery]=useState('')
  const rows=data.subscribers.filter(s=>s.email.toLowerCase().includes(query.trim().toLowerCase()))
  function edit(group?:Catalog['groups'][number]){
    setId(group?.id);setName(group?.name || '');setQuery('')
    const saved=new Set(group?.subscriberIds)
    setSelected(data.subscribers.filter(s=>saved.has(s.id)).map(s=>s.id))
  }
  async function save(remove=false){
    if(remove && !await confirm(t('删除该分组？订阅者将保留。','Delete this group? Subscribers will be kept.')))return
    await run(async()=>{
      await request(remove?{action:'remove',id}:{action:'group',id,name,subscriberIds:selected})
      await reload()
      edit()
    })
  }
  return <div className="grid gap-4 md:grid-cols-[minmax(190px,1fr)_2fr]">
    <Card className="space-y-2 p-4">
      <Button variant="outline" onClick={()=>edit()}>{t('新建分组','New group')}</Button>
      {data.groups.map(g=><button key={g.id} onClick={()=>edit(g)} aria-pressed={id===g.id}
        className="flex w-full cursor-pointer justify-between gap-2 rounded-md p-2 text-sm hover:bg-[var(--c-muted)] aria-pressed:bg-[var(--c-muted)]">
        <span className="truncate">{g.name}</span><span>{g.subscriberIds.length}</span></button>)}
    </Card>
    <Card className="min-w-0 space-y-3 p-5">
      <CardTitle>{t('分组成员','Group members')} · {selected.length}</CardTitle>
      <Input value={name} onChange={e=>setName(e.target.value)} maxLength={80} placeholder={t('分组名称','Group name')}/>
      <Input value={query} onChange={e=>setQuery(e.target.value)} placeholder={t('按邮箱筛选','Filter by email')}/>
      <div className="flex gap-2">
        <Button size="sm" variant="secondary" onClick={()=>setSelected([...new Set([...selected,...rows.map(s=>s.id)])])}>{t('全选筛选结果','Select matches')}</Button>
        <Button size="sm" variant="ghost" onClick={()=>setSelected(selected.filter(n=>!rows.some(r=>r.id===n)))}>{t('移出筛选结果','Remove matches')}</Button>
      </div>
      <div className="max-h-80 overflow-y-auto">
        {rows.map(s=><label key={s.id} className="flex cursor-pointer items-center gap-3 rounded-md p-2 text-sm hover:bg-[var(--c-muted)]">
          <input type="checkbox" checked={selected.includes(s.id)} onChange={e=>setSelected(e.target.checked?[...selected,s.id]:selected.filter(n=>n!==s.id))}/>
          <span className="min-w-0 flex-1 truncate">{s.email}</span><span className={muted}>{s.active?s.locale:t('已停用','Inactive')}</span>
        </label>)}
      </div>
      <div className="flex gap-2">
        <Button disabled={!name.trim()} onClick={()=>save()}>{t('保存分组','Save group')}</Button>
        {id && <Button variant="destructive" onClick={()=>save(true)}>{t('删除分组','Delete group')}</Button>}
      </div>
    </Card>
  </div>
}
