import { randomBytes } from 'node:crypto'
import type { Payload } from 'payload'
import { isAdminUser } from '../access'
import { digest,SecurityError } from './factors'
import { schema } from './audit'

const table=schema+'.personal_tokens'
export const tokenPrefix='dp_pat_'
export type Scope='read'|'write'
export async function issueToken(client:Payload,id:number,label:string,scope:Scope,days:number){
  const token=tokenPrefix+randomBytes(32).toString('base64url')
  const result=await client.db.pool.query(`INSERT INTO ${table}(owner,label,scope,digest,suffix,expires_at)
    VALUES ($1,$2,$3,$4,$5,now()+$6*interval '1 day') RETURNING id`,
    [id,label,scope,digest(token),token.slice(-6),days])
  return {token,id:result.rows[0].id as number}
}
export async function revokeToken(client:Payload,owner:number,id:number){
  const result=await client.db.pool.query(`UPDATE ${table} SET revoked_at=now(),updated_at=now()
    WHERE owner=$1 AND id=$2 AND revoked_at IS NULL`,[owner,id])
  if(!result.rowCount)throw new SecurityError('changed')
}
export async function resolveToken(client:Payload,key:string){
  if(!/^dp_pat_[A-Za-z0-9_-]{43}$/.test(key))return null
  const {rows}=await client.db.pool.query(`UPDATE ${table} SET last_used=now()
    WHERE digest=$1 AND revoked_at IS NULL AND expires_at>now() AND scope IN ('read','write')
    RETURNING owner,scope,id`,[digest(key)])
  if(!rows.length)return null
  const user=await client.findByID({collection:'users',id:Number(rows[0].owner),depth:0,disableErrors:true})
  if(!user || !isAdminUser(user) || (user.approvalStatus && user.approvalStatus!=='approved'))return null
  return {user:{...user,collection:'users' as const},scope:rows[0].scope as Scope,tokenId:Number(rows[0].id)}
}

export async function securityOverview(client:Payload,owner:number){
  const [factor,tokens]=await Promise.all([
    client.db.pool.query(`SELECT secret_box IS NOT NULL AS enabled,jsonb_array_length(recovery) AS remaining
      FROM ${schema}.account_factors WHERE owner=$1`,[owner]),
    client.db.pool.query(`SELECT id,label,scope,suffix,created_at AS created,expires_at AS expires,last_used AS used,
      CASE WHEN revoked_at IS NOT NULL THEN 'revoked' WHEN expires_at<=now() THEN 'expired' ELSE 'active' END AS state
      FROM ${table} WHERE owner=$1 ORDER BY id DESC`,[owner]),
  ])
  return {enabled:!!factor.rows[0]?.enabled,remaining:factor.rows[0]?.remaining || 0,tokens:tokens.rows}
}
