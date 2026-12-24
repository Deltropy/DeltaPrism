import { mediaDirectory } from '../preset'
import { readFile, stat } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { stringify } from 'yaml'
import type { Payload } from 'payload'
import { hash, limit, validPath, VaultError, type Files } from './files'
import { pack } from './archive'
import { lexicalToMarkdown } from '../content/lexical-markdown'

export type Language='en'|'zh-CN'
type Local=Partial<Record<Language,string|null>>
type LocalRichText=Partial<Record<Language,unknown>>
export interface StoredNote {
  id:number; vaultMeta:string; slug:string; path:string; tags:string[]; aliases:string[]
  title:Local; markdown:Local; excerpt:Local; body?:LocalRichText
  updatedAt:string; vaultHash?:string|null
  status?:string|null; publishedAt?:string|null
}
function field(value:unknown):Local {
  return typeof value==='object' && value!==null ? value as Local : {}
}
function richText(value:unknown):LocalRichText {
  return typeof value==='object' && value!==null ? value as LocalRichText : {}
}
export async function records(client:Payload) {
  const [articles,assets]=await Promise.all([
    client.find({collection:'posts',draft:true,locale:'all',pagination:false,depth:0,
      select:{slug:true,title:true,markdown:true,body:true,excerpt:true,aliases:true,tags:true,vaultMeta:true,vaultHash:true,vaultPath:true,updatedAt:true,publishedAt:true,_status:true}}),
    client.find({collection:'media',pagination:false,depth:0,where:{vaultPath:{exists:true}},
      select:{filename:true,_objectKey:true,vaultPath:true,vaultHash:true,updatedAt:true}}),
  ])
  const notes:StoredNote[]=articles.docs.map(doc=>({
    id:doc.id,vaultMeta:doc.vaultMeta || '',slug:doc.slug,path:doc.vaultPath || '',tags:doc.tags || [],aliases:doc.aliases || [],
    title:field(doc.title),markdown:field(doc.markdown),excerpt:field(doc.excerpt),body:richText(doc.body),
    updatedAt:doc.updatedAt,vaultHash:doc.vaultHash,status:doc._status || null,publishedAt:doc.publishedAt || null,
  }))
  return {notes,assets:assets.docs}
}
export function local(note:StoredNote,locale:Language) {
  return {
    title:note.title[locale] || '',markdown:note.markdown[locale] || '',excerpt:note.excerpt[locale] || '',
    vaultMeta:note.vaultMeta,tags:note.tags,aliases:note.aliases,
  }
}
export function digest(data:ReturnType<typeof local>) {
  return hash(JSON.stringify([data.title,data.markdown,data.excerpt,data.tags,data.aliases,...(data.vaultMeta?[data.vaultMeta]:[])]))
}
export async function mediaBytes(filename?:string|null,objectKey?:string|null) {
  if (!filename || basename(filename)!==filename) throw new VaultError('无效媒体路径')
  if(filename==='.' || filename==='..' || filename.includes('\\'))throw new VaultError('无效媒体路径')
  const {remoteBytes}=await import('../media/storage')
  const remote=await remoteBytes(filename,limit,objectKey)
  if(remote)return remote
  const path=join(/*turbopackIgnore: true*/ process.cwd(),mediaDirectory,filename)
  if ((await stat(path)).size>limit) throw new VaultError('附件超过 64 MB')
  return readFile(path)
}

async function noteMarkdown(client:Payload,note:StoredNote,locale:Language) {
  if (note.markdown[locale]?.trim()) return note.markdown[locale] || ''
  return lexicalToMarkdown(client,note.body?.[locale])
}

function hasContent(note:StoredNote,locale:Language) {
  return Boolean(note.markdown[locale]?.trim() || note.body?.[locale] || note.title[locale]?.trim() || note.excerpt[locale]?.trim())
}

function exportLocale(note:StoredNote,requested?:Language):Language {
  const stored=note.vaultHash?.match(/^(en|zh-CN):/)?.[1] as Language|undefined
  if (requested && hasContent(note,requested)) return requested
  if (stored && hasContent(note,stored)) return stored
  if (hasContent(note,'zh-CN')) return 'zh-CN'
  if (hasContent(note,'en')) return 'en'
  return requested || stored || 'en'
}

export const defaultExportFolder='Posts'

export async function exportVault(client:Payload,options:{locale?:Language}={}) {
  const {notes,assets}=await records(client)
  const files:Files=new Map()
  let total=0
  function append(path:string,bytes:Buffer) {
    path=validPath(path)
    total+=bytes.length
    if (files.has(path)) throw new VaultError('存在重名文件 '+path)
    if (total>limit) throw new VaultError('导出超过 64 MB')
    files.set(path,bytes)
  }
  function freePath(slug:string,id:number) {
    const base=defaultExportFolder+'/'+slug+'.md'
    if (!files.has(base) && !notes.some(note=>note.path===base)) return base
    return defaultExportFolder+'/'+slug+'-'+id+'.md'
  }
  for (const note of notes) {
    const locale=exportLocale(note,options.locale)
    const {title,tags,aliases,excerpt}=local(note,locale)
    const markdown=await noteMarkdown(client,note,locale)
    const path=note.path || freePath(note.slug,note.id)
    let extra:Record<string,unknown>={}
    try {
      const parsed=JSON.parse(note.vaultMeta || '{}')
      if (parsed && typeof parsed==='object' && !Array.isArray(parsed)) extra=parsed
    } catch {}
    const yaml=stringify({...extra,title,slug:note.slug,lang:locale,tags,aliases,description:excerpt})
    append(path,Buffer.from('---\n'+yaml+'---\n'+markdown))
  }
  for (const media of assets) if (media.vaultPath) append(media.vaultPath,await mediaBytes(media.filename,media._objectKey))
  if (!files.size) throw new VaultError('尚无可以导出的文章或附件')
  return pack(files)
}
