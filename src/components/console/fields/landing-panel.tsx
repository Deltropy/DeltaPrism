'use client'
import { useEffect,useState } from 'react'
import { useSite } from '../../theme-provider'
import { useConfirm,Option,OptionSelect } from '../controls'
import { useRouter } from 'next/navigation'
import type { describe } from '@/lib/landing/state'
import './landing-panel.css'

type Data={products:{name:string;slug:string}[];slug?:string;versions:ReturnType<typeof describe>}
async function request(data:unknown){
  const res=await fetch('/api/admin/landings',{method:'POST',
    headers:{'Content-Type':'application/json','x-admin-landings':'1'},body:JSON.stringify(data)})
  const value=await res.json()
  if(!res.ok) throw Error(value.error)
  return value
}
export function LandingPanel(){
  const confirm=useConfirm()
  const zh=useSite().locale.startsWith('zh')
  const t=(cn:string,en:string)=>zh?cn:en
  const router=useRouter()
  const [data,setData]=useState<Data>({products:[],versions:[]})
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [at,setAt]=useState('')
  const [url,setUrl]=useState('')
  const [version,setVersion]=useState('')
  const [external,setExternal]=useState(false)
  const states:Record<string,string>={draft:'草稿',active:'当前线上',history:'历史版本',scheduled:'待发布',retired:'已停用'}
  const pending=data.versions.some(v=>v.status==='scheduled')
  async function run(slug?:string,action?:object){
    setBusy(true)
    setError('')
    try {
      if(action) await request(action)
      setData(await request({action:'list',slug}))
      if(action) router.refresh()
      setAt('')
    } catch(e){setError(String(e))}
    finally{setBusy(false)}
  }
  useEffect(()=>{void run()},[])
  useEffect(()=>{
    const next=data.versions.find(v=>v.status==='scheduled')
    if(!next?.publishAt || busy || error) return
    const delay=Math.max(1000,Date.parse(next.publishAt)-Date.now()+500)
    const timer=setTimeout(()=>void run(data.slug),Math.min(delay,2147483647))
    return ()=>clearTimeout(timer)
  },[data,busy,error])
  async function upload(file:File){
    try{
      if(file.size>5*1024*1024) throw Error('Package too large')
      const artifact=JSON.parse(await file.text())
      if(artifact.slug!==data.slug) throw Error(t('请选择与包匹配的产品','Select the matching product'))
      if(await confirm(t('确认已审核代码并上传草稿？预览时脚本会在主站运行。','Upload reviewed draft? Preview executes code on this origin.')+' '+artifact.version,t('上传','Upload')))
        await run(data.slug,{action:'upload',artifact})
    }catch(e){setError(String(e))}
  }
  return <section className="dp-landing-panel text-sm">
    <h3 className="text-xl font-semibold">{t('发布管理','Release management')}</h3>
    <fieldset disabled={busy}>
      {data.slug && <OptionSelect className="flex" value={data.slug} onValueChange={v=>void run(v)}>
        {data.products.map(p=><Option key={p.slug} value={p.slug}>{p.name} · {p.slug}</Option>)}
      </OptionSelect>}
      <button type="button" onClick={()=>void run(data.slug)}>{t('刷新','Refresh')}</button>
      {data.slug && <>
        <OptionSelect className="flex" value={external?'embed':'build'} onValueChange={v=>setExternal(v==='embed')}>
          <Option value="build">{t('独立构建包','Build')}</Option>
          <Option value="embed">{t('第三方沙箱','Sandbox embed')}</Option>
        </OptionSelect>
        {external?<>
          <input type="url" placeholder="https://" value={url} onChange={e=>setUrl(e.target.value)}/>
          <input placeholder={t('版本号','Version')} value={version} onChange={e=>setVersion(e.target.value)}/>
          <button type="button" onClick={()=>void run(data.slug,{action:'upload',artifact:{api:1,slug:data.slug,version,externalUrl:url}})}>
            {t('保存草稿','Save draft')}</button>
        </>:<label>{t('上传草稿','Upload draft')} <input type="file" accept=".json" onChange={e=>{
          const file=e.target.files?.[0]
          e.target.value=''
          if(file) void upload(file)
        }}/></label>}
      </>}
    </fieldset>
    {error && <p role="alert">{error}</p>}
    {!data.versions.some(v=>v.status==='active') && <p>{t('当前使用站点设置中的产品页。','Using the CMS product page.')}</p>}
    {data.versions.some(v=>v.status==='draft') && !pending && <label>
      {t('计划发布时间','Schedule')} · {Intl.DateTimeFormat().resolvedOptions().timeZone}{' '}
      <input type="datetime-local" value={at} onChange={e=>setAt(e.target.value)}/>
    </label>}
    {data.versions.map(v=>{
      const button=(action:string,label:string,time?:string)=><button type="button" data-action={action} onClick={async()=>{
        const warning=['rollback','restore'].includes(action) && pending?t(' 将取消待发布版本。',' Pending publication will be cancelled.'):''
        if(await confirm(label+' · '+v.slug+' '+v.version+' '+(time||'')+'?'+warning,label))
          void run(data.slug,{action,id:v.id,at:time?new Date(time).toISOString():undefined})
      }}>{label}</button>
      return <fieldset key={v.id} disabled={busy} data-version={v.version}>
        <strong>{v.version}</strong>
        <span>{zh?states[v.status]:v.status}</span>
        {v.publishAt && <time>{new Date(v.publishAt).toLocaleString()}</time>}
        <code title={v.digest}>{v.source || v.digest.slice(0,12)}</code>
        <a href={v.preview} target="_blank" rel="noopener noreferrer">{t('预览','Preview')} ↗</a>
        {v.status==='active' && button('restore',t('恢复 CMS 页面','Restore CMS'))}
        {v.status==='scheduled' && button('cancel',t('取消定时','Cancel schedule'))}
        {v.status==='draft' && !pending && (at?button('publish',t('定时发布','Schedule'),at):button('publish',t('立即发布','Publish now')))}
        {['retired','history'].includes(v.status) && button('rollback',t('回滚到此版本','Roll back'))}
      </fieldset>
    })}
  </section>
}
