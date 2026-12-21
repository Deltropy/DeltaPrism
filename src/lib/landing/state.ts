import { z } from 'zod'
import type { LandingRelease } from '@/payload-types'

export const slug=z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
export const artifact=z.object({
  api:z.literal(1),slug,version:z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/),
  source:z.string().max(200).optional(),script:z.string().optional(),css:z.string().optional(),
  externalUrl:z.string().url().max(2048).optional(),
}).strict().refine(value=>{
  if(value.externalUrl){
    try {
      const url=new URL(value.externalUrl)
      return url.protocol==='https:' && !url.username && !url.password && value.script===undefined && value.css===undefined
    } catch {return false}
  }
  return value.script?.includes('prism:landing') && typeof value.css==='string'
},'Expected an API v1 script and CSS or an HTTPS embed.')
export const id=z.number().int().positive().max(2147483647)
export const change=z.object({action:z.enum(['publish','rollback','cancel','restore']),id,
  at:z.string().datetime({offset:true}).optional()}).strict()
export type Version=Omit<LandingRelease,'script'|'css'>
export class ReleaseError extends Error {}

export function describe(rows:Version[],now:number) {
  const active=rows.filter(v=>!v.retired && v.publishAt && Date.parse(v.publishAt)<=now)
    .sort((a,b)=>Date.parse(b.publishAt!)-Date.parse(a.publishAt!) || b.id-a.id)[0]
  return rows.map(v=>({...v,preview:'/landing-preview/'+v.id,
    status:v.retired?'retired':!v.publishAt?'draft':Date.parse(v.publishAt)>now?'scheduled':v===active?'active':'history'}))
}

export function transition(rows:Version[],args:z.infer<typeof change>,now:number) {
  const versions=describe(rows,now)
  const target=versions.find(v=>v.id===args.id)
  if(!target) throw new ReleaseError('Version not found')
  const scheduled=versions.filter(v=>v.status==='scheduled')
  const reset=scheduled.map(v=>({id:v.id,publishAt:null,retired:false}))
  if(args.at && args.action!=='publish') throw new ReleaseError('Only publication can be scheduled')
  if(args.action==='cancel' && target.status==='scheduled') return reset
  if(args.action==='restore' && target.status==='active')
    return [...reset,...versions.filter(v=>['active','history'].includes(v.status))
      .map(v=>({id:v.id,publishAt:v.publishAt,retired:true}))]
  if(args.action==='rollback' && ['history','retired'].includes(target.status))
    return [...reset,{id:target.id,publishAt:new Date(now).toISOString(),retired:false}]
  if(args.action==='publish' && target.status==='draft'){
    if(args.at && Date.parse(args.at)<=now) throw new ReleaseError('Choose a future time')
    if(scheduled.length) throw new ReleaseError('Cancel the scheduled release first')
    return [{id:target.id,publishAt:new Date(args.at || now).toISOString(),retired:false}]
  }
  throw new ReleaseError('Version state changed. Refresh and retry.')
}
