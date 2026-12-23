'use client'
import { diffLines } from 'diff'
import { useMemo } from 'react'
import type { Choices,Plan,Resolution } from '@/lib/vault/types'

export type Decisions={choices:Choices;choose:(path:string,value?:Resolution)=>void}
function Diff({before,after}:{before:string;after:string}) {
  const changes=useMemo(()=>diffLines(before,after,{maxEditLength:1500,timeout:140}),[before,after])
  if (before===after) return null
  return <pre className="vault-diff">{changes?changes.map((part,i)=>
    <span key={i} data-change={part.added?'add':part.removed?'remove':'equal'}>
      {part.value.trimEnd().split('\n').map(line=>(part.added?'+ ':part.removed?'− ':'  ')+line).join('\n')+'\n'}
    </span>):'后台版本\n'+before+'\n来源版本\n'+after}</pre>
}

export function Conflict({item,choices,choose}:{item:Plan['notes'][number]|Plan['assets'][number]} & Decisions) {
  const path=item.path
  if (item.change!=='conflict') return null
  const current=choices[path]
  const note='conflict' in item ? item.conflict : undefined
  if (!note && !('previous' in item && item.previous)) return <p>存在路径或标识冲突，请先核对重名记录。</p>
  const markdown='markdown' in item?item.markdown:''
  return <div className="vault-conflict">
    <strong>冲突 · {path}</strong>
    {note ? <>
      <p>− 后台版本　+ 来源版本</p>
      <Diff before={note.before} after={note.after}/>
      <Diff before={note.local} after={markdown}/>
    </> : 'previous' in item && <p>附件 SHA-256<br/>后台 {item.previous}<br/>来源 {item.digest}</p>}
    <div className="vault-tabs">
      <button type="button" aria-pressed={!current} onClick={()=>choose(path)}>跳过</button>
      <button type="button" aria-pressed={current?.choice==='local'} onClick={()=>choose(path,{choice:'local'})}>保留后台</button>
      <button type="button" aria-pressed={current?.choice==='source'} onClick={()=>choose(path,{choice:'source'})}>采用来源</button>
      {note && <button type="button" aria-pressed={current?.choice==='merge'}
        onClick={()=>choose(path,{choice:'merge',markdown:current?.markdown??note.local})}>手动合并</button>}
    </div>
    {current?.choice==='merge' && <>
      <p>编辑合并后的 Markdown 正文。标题、标签与其他属性沿用后台版本。</p>
      <textarea rows={10} aria-label="合并正文" value={current.markdown}
        onChange={e=>choose(path,{choice:'merge',markdown:e.target.value})}/>
    </>}
  </div>
}
