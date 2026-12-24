import type { Payload } from 'payload'
import { audit } from './audit'

type Identity={client:Payload;actor:number;tokenId?:number}
const actors=new WeakMap<Request,Identity>()
export function identify(request:Request,client:Payload,actor:number,tokenId?:number){
  actors.set(request,{client,actor,tokenId})
}

const verbs=new Set(['group','remove','prepare','send','retry','bounce','update','delete','create','publish',
  'upload','restore','rollback','cancel','export','apply','save','run','user','member','subscriber','redirect','webhook'])
const collections=new Set(['posts','pages','studies','moments','announcements','members','subscribers','users','webhooks','redirects','links','media'])
async function describe(request:Request,name:string){
  const url=new URL(request.url)
  const id=url.pathname.match(/\/(\d+)$/)?.[1]
  let action=request.method.toLowerCase()
  let target=id?'#'+id:''
  if(name==='vault'){
    const op=url.searchParams.get('action')||''
    if(verbs.has(op))action=op
  }else if(request.headers.get('content-type')?.startsWith('application/json') && ['bulk','audience','newsletter','integrations','media','deliveries','landings'].includes(name)){
    const body=await request.clone().json().catch(()=>null)
    if(verbs.has(body?.action))action=body.action
    if(verbs.has(body?.kind))action+='.'+body.kind
    if(collections.has(body?.collection))target=body.collection
    if(Number.isSafeInteger(body?.id))target+=' #'+body.id
    if(Array.isArray(body?.ids))target+=' #'+body.ids.filter(Number.isSafeInteger).slice(0,20).join(',')
  }
  return {action:name+'.'+action,target:target.trim()}
}

export function audited<A extends unknown[]>(name:string,handler:(req:Request,...rest:A)=>Promise<Response>){
  return async(request:Request,...rest:A)=>{
    const {action,target}=await describe(request,name)
    let outcome:'failure'|'success'|'denied'='failure'
    try{
      const response=await handler(request,...rest)
      outcome=response.ok?'success':[401,403].includes(response.status)?'denied':'failure'
      if(name==='bulk' && response.ok){
        const result=await response.clone().json().catch(()=>null)
        if(result?.errors?.length || result?.skipped)outcome='failure'
      }
      return response
    }finally{
      const actor=actors.get(request)
      if(actor)await audit(actor.client,actor.actor,action,outcome,target,actor.tokenId)
    }
  }
}
