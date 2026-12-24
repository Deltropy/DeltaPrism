import type { Payload } from 'payload'
import { demo } from '../preset'

export const schema=demo?'public':'prism'
type Outcome='success'|'denied'|'failure'
export async function audit(client:Payload,actor:number|null,action:string,outcome:Outcome,target='',tokenId?:number){
  // Callers supply fixed event names and record IDs only. Never log request bodies or headers.
  try{
    await client.db.pool.query(`INSERT INTO ${schema}.audit_events(actor,action,outcome,target,token_id)
      VALUES ($1,$2,$3,$4,$5)`,[actor,action,outcome,target.slice(0,160),tokenId??null])
  }catch{
    client.logger.error('Audit write failed for '+action)
  }
}

export async function events(client:Payload,params:URLSearchParams){
  const search=(params.get('q')||'').trim().slice(0,100)
  const page=Math.min(100000,Math.max(1,Math.floor(Number(params.get('page'))||1)))
  const filter=params.get('outcome') || ''
  const {rows}=await client.db.pool.query(`SELECT id,actor,action,target,outcome,token_id AS token,created_at AS time
    FROM ${schema}.audit_events WHERE ($1='' OR strpos(lower(concat_ws(' ',actor,action,target,token_id)),lower($1))>0)
    AND ($2='' OR outcome=$2) ORDER BY id DESC LIMIT 26 OFFSET $3`,[search,filter,(page-1)*25])
  return {items:rows.slice(0,25),more:rows.length>25}
}
