import { APIError,type CollectionBeforeDeleteHook,type Payload } from 'payload'
import type { Media } from '@/payload-types'

type Asset=Pick<Media,'id'|'filename'|'vaultPath'|'sizes'>
const relations=new Set(['media','avatar','cover','logo'])
const normalized=(value:string)=>value.normalize('NFC').toLowerCase()

export function referenceIndex(assets:Asset[]){
  const names=new Map<string,number>()
  const special=new Map<string,number>()
  const refs=new Map<number,Set<string>>()
  function mark(value:unknown,label:string){
    if(Array.isArray(value)){for(const part of value)mark(part,label);return}
    const id=typeof value==='object' && value!==null && 'id' in value?value.id:value
    if(typeof id==='number' || typeof id==='string')refs.get(Number(id))?.add(label)
  }
  for(const item of assets){
    refs.set(item.id,new Set())
    if(item.vaultPath)mark(item.id,'Vault')
    for(const file of [item.filename,...Object.values(item.sizes||{}).map(v=>v?.filename)]){
      if(!file)continue
      const key=normalized(file)
      names.set(key,item.id)
      if(!/^[\p{L}\p{M}\p{N}._-]+$/u.test(key))special.set(key,item.id)
    }
  }
  function inspect(value:unknown,label:string){
    if(!value)return
    if(typeof value==='string'){
      if(!value.includes('/') && !value.includes('%') && !value.includes('.'))return
      const text=value.replace(/\\\//g,'/').replace(/(?:%[0-9a-f]{2})+/gi,part=>{
        try{return decodeURIComponent(part)}catch{return part}
      })
      for(const token of normalized(text).split(/[\s/\\<>"'`?#()[\]{}|,;=]+/)){
        const id=names.get(token)
        if(id)mark(id,label)
      }
      // Preserve filenames containing spaces, parentheses and other URL delimiters.
      if(special.size && text.includes('/media/file/')){
        for(const tail of normalized(text).split('/media/file/').slice(1)){
          for(const [name,id] of special)if(tail.startsWith(name))mark(id,label)
        }
      }
      return
    }
    if(typeof value!=='object')return
    if('relationTo' in value && value.relationTo==='media' && 'value' in value)mark(value.value,label)
    for(const [key,field] of Object.entries(value)){
      if(relations.has(key))mark(field,label)
      inspect(field,label)
    }
  }
  return {inspect,refs}
}

const versioned=['posts','pages','studies'] as const
export async function scanMedia(client:Payload,assets:Asset[]){
  const {inspect,refs}=referenceIndex(assets)
  if(!assets.length)return refs
  const options={depth:0,locale:'all',limit:100,overrideAccess:true} as const
  inspect(await client.findGlobal({slug:'site-settings',locale:'all',depth:0}),'site-settings')
  for(const collection of [...versioned,'moments','members','links','announcements','redirects','landing-releases'] as const){
    for(let page=1;;page++){
      const rows=await client.find({...options,collection,page,sort:'id',showHiddenFields:true})
      for(const doc of rows.docs)inspect(doc,collection+' #'+doc.id)
      if(!rows.hasNextPage)break
    }
  }
  for(const collection of versioned){
    for(let page=1;;page++){
      const rows=await client.findVersions({...options,collection,page,sort:'id'})
      for(const row of rows.docs)inspect(row.version,collection+' · revision #'+row.id)
      if(!rows.hasNextPage)break
    }
  }
  return refs
}

// Only a server-created context can share a fresh scan within one bulk operation.
const scans=new WeakMap<object,Map<number,Set<string>>>()
export async function mediaDeleteContext(client:Payload,ids:number[]){
  const {docs}=await client.find({collection:'media',where:{id:{in:ids}},pagination:false,depth:0})
  const context={}
  scans.set(context,await scanMedia(client,docs))
  return context
}
export const guardMedia:CollectionBeforeDeleteHook=async({id,req,context})=>{
  let links=scans.get(context)?.get(Number(id))
  if(!links){
    const asset=await req.payload.findByID({collection:'media',id,depth:0,req})
    links=(await scanMedia(req.payload,[asset])).get(Number(id))
  }
  if(!links || links.size)throw new APIError('Media in use · '+[...(links||[])].slice(0,3).join(', '),409)
}
