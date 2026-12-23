'use client'
import { Conflict,type Decisions } from './vault-conflict'
import { AssetPreview, type Loader } from './vault-asset'
import Markdown from 'react-markdown'
import gfm from 'remark-gfm'
import { useState } from 'react'
import type { Plan,Change } from '@/lib/vault/types'

const statuses={new:'新增',update:'更新',same:'相同',conflict:'冲突'}
function Badge({change}:{change:Change}) {
  return <small data-state={change}>{statuses[change]}</small>
}
export function VaultPreview({plan,load,...decisions}:{plan:Plan;load:Loader} & Decisions) {
  const [selected,setSelected]=useState(Math.max(0,plan.notes.findIndex(n=>n.change==='conflict')))
  const [raw,setRaw]=useState(false)
  const note=plan.notes[selected]
  const rows=[...plan.notes,...plan.assets]
  const broken=plan.notes.flatMap(n=>n.links.filter(l=>!l.path))
  const jump=(path?:string)=>{
    const i=plan.notes.findIndex(n=>n.path===path)
    if(i>=0) setSelected(i)
  }
  return <>
    <div className="vault-summary">
      <b>{plan.notes.length} 篇笔记 · {plan.assets.length} 个附件</b>
      {Object.entries(statuses).map(([key,title])=><span key={key}>{title} {rows.filter(r=>r.change===key).length}</span>)}
      <span>未解析 {broken.length}</span>
    </div>
    <div className="vault-columns">
      <div className="vault-list">
        {plan.notes.map((n,i)=><button type="button" key={n.path} aria-pressed={i===selected} onClick={()=>setSelected(i)}>
          <Badge change={n.change}/><span>{decisions.choices[n.path]?'✓ ':''}{n.path}</span>
        </button>)}
      </div>
      <section key={note.path} className="vault-note">
        <button type="button" className="vault-toggle" onClick={()=>setRaw(!raw)}>{raw?'排版':'源码'}</button>
        <h3>{note.title}</h3>
        <p>引用 {note.links.length} · 反向链接 {note.backlinks.length}</p>
        <div className="vault-links">
          {note.links.map((link,i)=><button type="button" key={i} onClick={()=>jump(link.path)}
            disabled={!plan.notes.some(n=>n.path===link.path)} title={link.path}>
            {link.path?'↗ ':'未解析 · '}{link.target}</button>)}
          {note.backlinks.map(path=><button type="button" key={path} onClick={()=>jump(path)}>↙ {path}</button>)}
        </div>
        <Conflict item={note} {...decisions}/>
        {raw ? <pre>{note.markdown}</pre> :
          <Markdown remarkPlugins={[gfm]} skipHtml components={{
            img:({alt})=><span>〔{alt || '图片'}〕</span>,
            a:({children})=><u>{children}</u>,
          }}>{note.markdown}</Markdown>}
      </section>
    </div>
    <details open={plan.assets.length>0}>
      <summary>附件清单 · 忽略 {plan.ignored} 个未引用文件</summary>
      {plan.assets.map(a=><div key={a.path}><AssetPreview asset={a} load={load}>
        <Badge change={a.change}/>
      </AssetPreview><Conflict item={a} {...decisions}/></div>)}
    </details>
  </>
}
