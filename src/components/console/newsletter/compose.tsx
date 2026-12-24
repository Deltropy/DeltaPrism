import { useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Plus, X } from 'lucide-react'
import { Button } from '../../ui/button'
import { Card,CardTitle } from '../../ui/card'
import { Input,Textarea } from '../../ui/input'
import { Option,OptionSelect } from '../controls'
import { menu,muted,request,useLabels,type Catalog,type Run } from './shared'

export function Compose({data,run,open}:{data:Catalog;run:Run;open:(id:number)=>Promise<void>}){
  const {zh,t}=useLabels()
  const [subject,setSubject]=useState('')
  const [intro,setIntro]=useState('')
  const [group,setGroup]=useState('all')
  const [query,setQuery]=useState('')
  const [ids,setIds]=useState<number[]>([])
  const key=useRef('')
  const fingerprint=useRef('')
  const title=(id:number)=>{
    const story=data.posts.find(post=>post.id===id)
    return story?.title[zh?'zh':'en'] || story?.slug || '#'+id
  }
  function move(i:number,to:number){
    const next=[...ids]
    next.splice(to,0,...next.splice(i,1))
    setIds(next)
  }
  function prepare(){
    void run(async()=>{
      const content=JSON.stringify({subject,intro,ids,group})
      if(!key.current || fingerprint.current!==content)key.current=crypto.randomUUID()
      fingerprint.current=content
      const {id}=await request<{id:number}>({action:'prepare',key:key.current,subject,intro,posts:ids,group:group==='all'?null:Number(group)})
      await open(id)
      key.current=''
      setSubject('');setIntro('');setIds([]);setGroup('all')
    })
  }
  return <div className="grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
    <Card className="space-y-4 p-5">
      <CardTitle>{t('简报内容','Issue details')}</CardTitle>
      <Input value={subject} maxLength={160} placeholder={t('邮件主题','Email subject')} onChange={e=>setSubject(e.target.value)}/>
      <Textarea value={intro} rows={4} maxLength={5000} placeholder={t('写一段开场白（可选）','Introduction (optional)')} onChange={e=>setIntro(e.target.value)}/>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>{t('文章顺序','Reading order')} · {ids.length}/30</CardTitle>
        <OptionSelect className={menu} value={group} onValueChange={v=>{key.current='';setGroup(v)}}>
          <Option value="all">{t('全部有效订阅者','All active subscribers')}</Option>
          {data.groups.map(g=><Option key={g.id} value={String(g.id)}>{g.name}</Option>)}
        </OptionSelect>
      </div>
      {!ids.length && <p className={muted}>{t('从文章库添加文章，再用箭头调整顺序。','Add articles from the library, then use the arrows to reorder.')}</p>}
      {ids.map((id,i)=><div key={id} className="flex items-center gap-1 border-b border-[var(--c-hairline)] pb-2 text-sm">
        <span className={muted}>{i+1}</span><span className="min-w-0 flex-1 truncate px-2">{title(id)}</span>
        <Button size="icon" variant="ghost" aria-label={t('上移','Move up')} disabled={!i} onClick={()=>move(i,i-1)}><ArrowUp size={14}/></Button>
        <Button size="icon" variant="ghost" aria-label={t('下移','Move down')} disabled={i===ids.length-1} onClick={()=>move(i,i+1)}><ArrowDown size={14}/></Button>
        <Button size="icon" variant="ghost" aria-label={t('移除','Remove')} onClick={()=>setIds(ids.filter(n=>n!==id))}><X size={14}/></Button>
      </div>)}
      <p className={muted}>{t('按主题偏好和精选偏好匹配。生成预览不会发信。','Topics and featured-only preferences apply. Preview does not send mail.')}</p>
      <Button disabled={!ids.length||!subject.trim()} onClick={prepare}>{t('保存并预览','Save and preview')}</Button>
    </Card>
    <Card className="min-w-0 space-y-3 p-5">
      <CardTitle>{t('已公开文章','Published articles')}</CardTitle>
      <Input type="search" value={query} placeholder={t('搜索标题或路径','Search title or slug')} onChange={e=>setQuery(e.target.value)}/>
      <div className="max-h-[55vh] divide-y divide-[var(--c-hairline)] overflow-y-auto">
        {data.posts.filter(p=>!ids.includes(p.id) && [p.title.en,p.title.zh,p.slug].join(' ').toLowerCase().includes(query.toLowerCase())).map(p=>
          <button key={p.id} disabled={ids.length>=30} onClick={()=>setIds([...ids,p.id])}
            className="flex w-full cursor-pointer items-center gap-3 rounded-md p-2 text-left text-sm hover:bg-[var(--c-muted)] disabled:opacity-50">
            <Plus size={15} className="shrink-0"/><span>{title(p.id)}</span>
          </button>)}
      </div>
    </Card>
  </div>
}
