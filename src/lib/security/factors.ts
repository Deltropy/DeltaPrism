import { randomBytes,createHash } from 'node:crypto'
import { APIError,type CollectionBeforeLoginHook,type Payload } from 'payload'
import { Secret,TOTP } from 'otpauth'
import { seal,unseal } from '../vault/git'
import { audit,schema } from './audit'

const table=schema+'.account_factors'
const purpose='security/totp/'+schema
const period=30
export class SecurityError extends Error {}
export const digest=(text:string)=>createHash('sha256').update(text).digest('hex')
export function authenticator(secret:string,label:string){
  return new TOTP({issuer:'DeltaPrism',label,secret:Secret.fromBase32(secret),period,digits:6,algorithm:'SHA1'})
}
export function stepFor(secret:string,code:string,time=Date.now()){
  if(!/^\d{6}$/.test(code))return null
  const delta=authenticator(secret,'account').validate({token:code,window:1,timestamp:time})
  return delta===null?null:Math.floor(time/(period*1000))+delta
}
export function backupCodes(){
  return Array.from({length:10},()=>randomBytes(8).toString('hex').match(/.{4}/g)!.join('-'))
}
export const backupHash=(code:string)=>digest(code.toLowerCase().replace(/[-\s]/g,''))

export async function begin(client:Payload,id:number,email:string){
  const secret=new Secret({size:20}).base32
  const box=seal(secret,id,purpose)
  const result=await client.db.pool.query(`INSERT INTO ${table} AS f(owner,pending_box,pending_until)
    VALUES ($1,$2,now()+interval '10 minutes')
    ON CONFLICT (owner) DO UPDATE SET pending_box=EXCLUDED.pending_box,pending_until=EXCLUDED.pending_until
    WHERE f.secret_box IS NULL`,[id,box])
  if(!result.rowCount)throw new SecurityError('changed')
  return {secret,uri:authenticator(secret,email).toString()}
}

async function reserve(client:Payload,id:number){
  const result=await client.db.pool.query(`UPDATE ${table} SET
    attempts=CASE WHEN window_start>now()-interval '5 minutes' THEN attempts+1 ELSE 1 END,
    window_start=CASE WHEN window_start>now()-interval '5 minutes' THEN window_start ELSE now() END
    WHERE owner=$1 AND (window_start IS NULL OR window_start<=now()-interval '5 minutes' OR attempts<5)`,[id])
  if(!result.rowCount)throw new SecurityError('limited')
}

export async function enable(client:Payload,id:number,code:string,sid:string){
  const row=(await client.db.pool.query(`SELECT pending_box FROM ${table}
    WHERE owner=$1 AND secret_box IS NULL AND pending_until>now()`,[id])).rows[0]
  if(!row?.pending_box)throw new SecurityError('expired')
  await reserve(client,id)
  const step=stepFor(unseal(row.pending_box,id,purpose),code)
  if(step===null)throw new SecurityError('invalid')
  const codes=backupCodes()
  const result=await client.db.pool.query(`WITH activated AS (
    UPDATE ${table} SET secret_box=pending_box,pending_box=NULL,pending_until=NULL,recovery=$3::jsonb,
    last_step=$4,attempts=0,window_start=NULL,updated_at=now()
    WHERE owner=$1 AND pending_box=$2 AND secret_box IS NULL AND pending_until>now() RETURNING owner
  ), revoked AS (
    DELETE FROM ${schema}.users_sessions WHERE _parent_id IN (SELECT owner FROM activated) AND id<>$5
  ) SELECT owner FROM activated`,[id,row.pending_box,JSON.stringify(codes.map(backupHash)),step,sid])
  if(!result.rowCount)throw new SecurityError('changed')
  return codes
}

async function verify(client:Payload,id:number,code:string,box:string){
  await reserve(client,id)
  const step=stepFor(unseal(box,id,purpose),code)
  const recovery=step===null
  const hash=backupHash(code)
  const result=await client.db.pool.query(`UPDATE ${table} SET
    last_step=coalesce($3::numeric,last_step),attempts=0,window_start=NULL,
    recovery=CASE WHEN $3::numeric IS NULL THEN recovery - $4::text ELSE recovery END,updated_at=now()
    WHERE owner=$1 AND secret_box=$2 AND
    (($3::numeric IS NOT NULL AND $3>coalesce(last_step,-1)) OR ($3::numeric IS NULL AND recovery ? $4::text))`,
    [id,box,step,hash])
  if(!result.rowCount)throw new SecurityError('invalid')
  if(recovery)await audit(client,id,'totp.recovery','success')
}

export const checkFactor:CollectionBeforeLoginHook=async({user,req,context})=>{
  const id=Number(user.id)
  const client=req.payload
  const row=(await client.db.pool.query(`SELECT secret_box FROM ${table} WHERE owner=$1`,[id])).rows[0]
  if(row?.secret_box){
    const code=typeof context.factorCode==='string'?context.factorCode.trim():req.headers.get('x-totp-code')?.trim()
    if(!code)throw new APIError('factor_required',401)
    try{await verify(client,id,code,row.secret_box)}
    catch(e){
      await audit(client,id,'totp.verify','denied')
      if(e instanceof SecurityError)throw new APIError('factor_'+e.message,401)
      throw e
    }
  }
  if(typeof context.onReauthenticated==='function')context.onReauthenticated(id,row?.secret_box)
  return user
}

// Run the same password, lockout and second-factor checks without issuing another session.
export async function reauthenticate(client:Payload,user:{email:string;id:number},password:string,code:string){
  const complete=new Error('reauthenticated')
  let box:string|undefined
  try{
    await client.login({collection:'users',data:{email:user.email,password},context:{
      factorCode:code,onReauthenticated:(id:number,current?:string)=>{
        if(user.id!==id)throw new SecurityError('changed')
        box=current
        throw complete
      },
    }})
  }catch(e){
    if(e===complete)return box
    if(e instanceof Error && e.message==='factor_limited')throw new SecurityError('limited')
  }
  throw new SecurityError('credentials')
}

export async function changeFactor(client:Payload,id:number,box:string|undefined,disable:boolean){
  if(!box)throw new SecurityError('changed')
  const codes=disable?[]:backupCodes()
  const result=await client.db.pool.query(disable?
    `DELETE FROM ${table} WHERE owner=$1 AND secret_box=$2`:
    `UPDATE ${table} SET recovery=$3::jsonb,updated_at=now() WHERE owner=$1 AND secret_box=$2`,
    disable?[id,box]:[id,box,JSON.stringify(codes.map(backupHash))])
  if(!result.rowCount)throw new SecurityError('changed')
  return codes
}
