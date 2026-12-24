import { useState } from 'react'
import { RefreshCw, RotateCcw, Send } from 'lucide-react'
import { Card,CardTitle } from '../../ui/card'
import { Button } from '../../ui/button'
import { Input } from '../../ui/input'
import { Option,OptionSelect,useConfirm } from '../controls'
import { menu,muted,request,useLabels,type History,type Run } from './shared'

export function IssueHistory({issue,setIssue,run}:{issue:History;setIssue:(h:History)=>void;run:Run}){
  const {zh,t}=useLabels()
  const confirm=useConfirm()
  const [filter,setFilter]=useState('all')
  const [query,setQuery]=useState('')
  const [lang,setLang]=useState<'zh'|'en'>(zh?'zh':'en')
  const [page,setPage]=useState(1)
  const [progress,setProgress]=useState('')
  const labels:Record<string,string>={
    all:t('全部','All'),queued:t('待发送','Queued'),sending:t('待确认','Unconfirmed'),
    accepted:t('SMTP 已接收','SMTP accepted'),skipped:t('已跳过','Skipped'),
    failed:t('发送失败','Failed'),bounced:t('退信','Bounced'),
  }
  const matches=issue.recipients.filter(r=>(filter==='all'||filter===r.state)&&r.email.toLowerCase().includes(query.toLowerCase()))
  const queued=issue.recipients.filter(r=>r.state==='queued').length
  const failed=matches.filter(r=>['failed','bounced'].includes(r.state)).map(r=>r.records[0].id)
  const count=issue.recipients.length
  const pages=Math.max(1,Math.ceil(matches.length/25))
  const current=Math.min(page,pages)
  async function deliver(action:'send'|'retry'|'bounce',targets:number[]=[]){
    const n=action==='send'?queued:targets.length
    const label=action==='bounce'?t('标记退信','Mark bounced'):action==='retry'?t('重试','Retry'):t('发送','Send')
    const message=action==='bounce'?t('已收到该收件人的退信通知？','Have you received a bounce notice for this recipient?')
      :t('确认向 '+n+' 位收件人发送《'+issue.subject+'》？','Send “'+issue.subject+'” to '+n+' recipients?')
    if(!await confirm(message,label))return
    await run(async()=>{
      try{
        for(let i=0;i<n;i+=5){
          setProgress(label+' · '+i+'/'+n)
          const next=await request<History>({action,id:issue.id,attempts:targets.slice(i,i+5),attempt:targets[0]})
          setIssue(next)
          if(action==='send'&&!next.recipients.some(r=>r.state==='queued'))break
        }
      }finally{setProgress('')}
    })
  }
  return <div className="space-y-4">
    <Card className="space-y-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className={muted}>{issue.audience} · {new Date(issue.createdAt).toLocaleString()}</span>
        <div className="flex items-center gap-2">
          {progress && <span role="status">{progress}</span>}
          <Button size="sm" variant="ghost" onClick={()=>run(async()=>setIssue(await request<History>(undefined,issue.id)))}>
            <RefreshCw size={14}/>{t('刷新','Refresh')}</Button>
          {queued>0 && <Button onClick={()=>deliver('send')}><Send size={14}/>{queued===count?t('发送简报','Send newsletter'):t('继续发送','Resume')} · {queued}</Button>}
        </div>
      </div>
      <h2 className="break-words text-xl font-semibold">{issue.subject}</h2>
      <p className="whitespace-pre-wrap break-words text-sm">{issue.intro}</p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <CardTitle>{t('内容预览','Content preview')} · {issue.posts.length}</CardTitle>
        <Button size="sm" variant="outline" onClick={()=>setLang(lang==='zh'?'en':'zh')}>{lang==='zh'?'English':'中文'}</Button>
      </div>
      {issue.posts.map((p,i)=><div key={p.id} className="border-t border-[var(--c-hairline)] pt-3">
        <a href={'/news/'+encodeURIComponent(p.slug)} target="_blank" rel="noopener noreferrer" className="text-sm font-medium hover:underline">{i+1}. {p.title[lang]} ↗</a>
        <p className={muted}>{p.excerpt[lang]}</p>
      </div>)}
      <p className={muted}>{t('按收件人语言和订阅偏好发送。发送时请保持本页打开。','Language and topics follow subscriber preferences. Keep this page open while sending.')}</p>
    </Card>
    <Card className="space-y-3 p-5">
      <CardTitle>{t('逐封投递记录','Delivery history')} · {count}</CardTitle>
      <div className="flex flex-wrap gap-2">
        <Input className="max-w-60" placeholder={t('搜索邮箱','Search email')} value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}}/>
        <OptionSelect className={menu} value={filter} onValueChange={v=>{setFilter(v);setPage(1)}}>
          {Object.entries(labels).map(([v,name])=><Option key={v} value={v}>{name+' · '+(v==='all'?count:issue.recipients.filter(r=>r.state===v).length)}</Option>)}
        </OptionSelect>
        {!!failed.length && <Button variant="secondary" onClick={()=>deliver('retry',failed)}>
          <RotateCcw size={14}/>{t('重试筛选结果','Retry matches')} · {failed.length}</Button>}
      </div>
      {matches.slice((current-1)*25,current*25).map(r=><details key={r.id} className="rounded-lg border border-[var(--c-hairline)] p-3 text-sm">
        <summary className="cursor-pointer break-all">{r.email} · {labels[r.state]}</summary>
        <p className={muted}>{t('匹配文章','Matched articles')} · {issue.posts.filter(p=>r.stories.includes(p.id)).map(p=>p.title[lang]).join(' · ')}</p>
        {r.records.map(a=><p key={a.id} className="my-2 break-all text-xs">
          #{a.id} · {new Date(a.createdAt).toLocaleString()} · {labels[a.state]} {a.detail || a.messageId}
        </p>)}
        {r.state==='accepted' && <Button variant="outline" size="sm" onClick={()=>deliver('bounce',[r.records[0].id])}>{t('标记退信','Mark bounced')}</Button>}
        {['failed','bounced'].includes(r.state) && <Button variant="outline" size="sm" onClick={()=>deliver('retry',[r.records[0].id])}>{t('重试','Retry')}</Button>}
      </details>)}
      {!matches.length && <p className={muted}>{t('没有符合条件的收件人','No matching recipients')}</p>}
      {pages>1 && <div className="flex items-center gap-3">
        <Button disabled={current===1} onClick={()=>setPage(current-1)}>{t('上一页','Previous')}</Button>{current}/{pages}
        <Button disabled={current===pages} onClick={()=>setPage(current+1)}>{t('下一页','Next')}</Button>
      </div>}
    </Card>
  </div>
}
