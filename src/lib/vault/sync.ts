import { basename } from 'node:path'
import type { Payload } from 'payload'
import { references,vaultIndex,type VaultItem } from '../content/vault'
import { parseNote,uploadFile,hash,VaultError,type Files } from './files'
import { digest,local,mediaBytes,records,type StoredNote } from './storage'
import type { Change, Plan, Choices } from './types'

export function compare(previous:string|null|undefined, current:string, incoming:string):Change {
  if (current===incoming || previous===current+'|'+incoming) return 'same'
  return previous===current ? 'update' : 'conflict'
}
export async function planVault(client:Payload,files:Files,options:{publish?:boolean}={}) {
  const publish=Boolean(options.publish)
  const status=publish?'published':'draft'
  const publishDate=(old?:StoredNote)=>publish && !old?.publishedAt ? {publishedAt:new Date().toISOString()} : {}
  const {notes,assets}=await records(client)
  const parsed=[...files].filter(([p])=>/\.md$/i.test(p)).map(([p,b])=>parseNote(p,b))
  if (!parsed.length) throw new VaultError('未找到 Markdown 笔记，请检查目录或仓库路径')
  const items:VaultItem[]=parsed.map(({data:d})=>({
    path:d.vaultPath,aliases:[...d.aliases,d.title],slug:d.slug,url:'',
  }))
  for (const path of files.keys()) if (!/\.md$/i.test(path)) items.push({path,aliases:[],url:''})
  for (const n of notes) if (!files.has(n.path)) items.push({
    path:n.path || n.slug+'.md',aliases:[n.slug,...n.aliases,...Object.values(n.title).filter((t):t is string=>!!t)],slug:n.slug,url:'',
  })
  for (const a of assets) if (a.vaultPath && !files.has(a.vaultPath)) items.push({path:a.vaultPath,aliases:[],url:''})
  const lookup=vaultIndex(items)
  const incoming=new Map<string,Set<string>>()
  const plan:Plan={token:'',notes:[],assets:[],ignored:0}
  const stamps:string[]=[]
  const writes:Array<()=>Promise<unknown>>=[]
  const conflicts=new Map<string,(r:Choices[string])=>void>()
  const uploads:Array<()=>Promise<unknown>>=[]
  for (const {locale:detected,explicit,data} of parsed) {
    const path=data.vaultPath
    const matches=notes.filter(n=>n.path===path || n.slug===data.slug)
    const old=matches[0]
    const previous=old?.vaultHash?.split(':')[0]
    const locale=!explicit && (previous==='zh-CN' || previous==='en') ? previous : detected
    const vaultHash=locale+':'+digest(data)
    const current=old ? locale+':'+digest(local(old,locale)) : ''
    const detectedChange=!old ? 'new' : matches.length>1 || (old.path!==path && old.path!=='') ? 'conflict' :
      !old.path ? 'update' : compare(old.vaultHash,current,vaultHash)
    // With auto-publish, unchanged notes that are still drafts get published too.
    const change=publish && old && detectedChange==='same' && old.status!=='published' ? 'update' : detectedChange
    const links=references(data.markdown).map(({target,embed})=>{
      const match=lookup(path,target)
      if (match && match.path!==path) {
        const set=incoming.get(match.path) || new Set<string>()
        set.add(path)
        incoming.set(match.path,set)
      }
      return {target,embed,path:match?.path}
    })
    const row:Plan['notes'][number]={path,title:data.title,markdown:data.markdown,change,links,backlinks:[]}
    plan.notes.push(row)
    if (change==='conflict' && matches.length===1 && old.path===path) {
      const before=local(old,locale)
      const metadata=(n:typeof before)=>JSON.stringify({title:n.title,tags:n.tags,aliases:n.aliases,
        description:n.excerpt,properties:JSON.parse(n.vaultMeta || '{}')},null,2)
      row.conflict={local:before.markdown,before:metadata(before),after:metadata(data)}
      conflicts.set(path,r=>{
        if (r.choice==='merge' && (typeof r.markdown!=='string' || Buffer.byteLength(r.markdown)>2097152))
          throw new VaultError('合并正文无效')
        const next=r.choice==='source'?data:{...before,markdown:r.choice==='merge'?r.markdown!:before.markdown}
        const stamp=locale+':'+digest(next)
        writes.push(()=>client.update({collection:'posts',id:old.id,locale,draft:!publish,data:{
          title:next.title,markdown:next.markdown,tags:next.tags,aliases:next.aliases,excerpt:next.excerpt,
          vaultMeta:next.vaultMeta,vaultPath:path,vaultHash:stamp===vaultHash?stamp:stamp+'|'+vaultHash,_status:status,...publishDate(old),
        }}))
      })
    }
    stamps.push(JSON.stringify([path,vaultHash,change,current,old?.id,old?.updatedAt,links]))
    if (change==='new') writes.push(()=>client.create({collection:'posts',locale,draft:!publish,data:{...data,vaultHash,_status:status,...publishDate()}}))
    if (change==='update') writes.push(()=>client.update({collection:'posts',locale,draft:!publish,id:old.id,
      data:{vaultMeta:data.vaultMeta,title:data.title,markdown:data.markdown,tags:data.tags,aliases:data.aliases,excerpt:data.excerpt,vaultPath:path,vaultHash,_status:status,...publishDate(old)}}))
  }
  for (const note of plan.notes) note.backlinks=[...(incoming.get(note.path) || [])]
  let previewBytes=0
  for (const [path,bytes] of files) {
    if (/\.md$/i.test(path)) continue
    const usedBy=incoming.get(path)
    if (!usedBy) {plan.ignored++;continue}
    const file=await uploadFile(path,bytes)
    const matches=assets.filter(a=>a.vaultPath===path)
    const old=matches[0]
    const vaultHash=hash(bytes)
    const current=old ? hash(await mediaBytes(old.filename,old._objectKey)) : ''
    const change=!old ? 'new' : matches.length>1 ? 'conflict' : compare(old.vaultHash,current,vaultHash)
    stamps.push(JSON.stringify([path,vaultHash,change,current,old?.id,old?.updatedAt]))
    const image=file.mimetype.startsWith('image/') && (previewBytes+=bytes.length)<4000000
      ? 'data:'+file.mimetype+';base64,'+bytes.toString('base64') : undefined
    if (change==='conflict' && matches.length===1) conflicts.set(path,r=>{
      if (r.choice==='merge') throw new VaultError('二进制附件不能手动合并')
      uploads.push(()=>r.choice==='local'
        ? client.update({collection:'media',id:old.id,data:{vaultHash:current+'|'+vaultHash}})
        : client.update({collection:'media',id:old.id,file,data:{vaultHash}}))
    })
    plan.assets.push({path,previous:change==='conflict' && matches.length===1 ? current : undefined,mime:file.mimetype,digest:vaultHash,size:bytes.length,image,usedBy:[...usedBy],change})
    if (change==='new') uploads.push(()=>client.create({collection:'media',file,data:{vaultPath:path,vaultHash,alt:basename(path)}}))
    if (change==='update') uploads.push(()=>client.update({collection:'media',id:old.id,file,data:{vaultHash}}))
  }
  plan.token=hash(JSON.stringify(stamps.sort()))
  return {plan,apply:async(token:string,choices:Choices={},allowMedia=true)=>{
    if (token!==plan.token) throw new VaultError('来源或后台已变化，请重新预览')
    for (const [path,resolution] of Object.entries(choices)) {
      const resolve=conflicts.get(path)
      if (!resolve || !resolution || !['local','source','merge'].includes(resolution.choice))
        throw new VaultError('冲突选择无效，请重新预览')
      resolve(resolution)
    }
    if (!allowMedia) uploads.length=0
    for (const write of [...uploads,...writes]) await write()
    return {notes:writes.length,assets:uploads.length}
  }}
}
