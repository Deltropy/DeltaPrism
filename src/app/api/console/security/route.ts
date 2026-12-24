import { z } from 'zod'
import QRCode from 'qrcode'
import { noStoreJson,requireConsoleApi } from '@/lib/console-auth'
import { audit,events } from '@/lib/security/audit'
import { begin,enable,changeFactor,reauthenticate,SecurityError } from '@/lib/security/factors'
import { securityOverview,issueToken,revokeToken } from '@/lib/security/tokens'

const credentials={password:z.string().min(1).max(1024),code:z.string().trim().max(40).default('')}
const command=z.discriminatedUnion('action',[
  z.object({action:z.enum(['begin','enable','disable','rotate']),...credentials}),
  z.object({action:z.literal('issue'),label:z.string().trim().min(1).max(60),scope:z.enum(['read','write']),
    days:z.number().int().min(1).max(365),...credentials}),
  z.object({action:z.literal('revoke'),id:z.number().int().positive()}),
])

async function session(request:Request){
  const auth=await requireConsoleApi(request,{adminOnly:true})
  if(!auth.ok)return auth
  if(!auth.sid || request.headers.has('authorization'))return {ok:false as const,response:noStoreJson({error:'session'},403)}
  return {...auth,sid:auth.sid}
}
export async function GET(request:Request){
  const auth=await session(request)
  if(!auth.ok)return auth.response
  const params=new URL(request.url).searchParams
  return noStoreJson(params.has('audit')?await events(auth.payload,params):await securityOverview(auth.payload,auth.user.id))
}
export async function POST(request:Request){
  const auth=await session(request)
  if(!auth.ok)return auth.response
  if(!request.headers.get('content-type')?.startsWith('application/json'))return noStoreJson({error:'input'},400)
  const parsed=command.safeParse(await request.json().catch(()=>null))
  if(!parsed.success)return noStoreJson({error:'input'},400)
  const cmd=parsed.data
  const {payload:client,user}=auth
  const id=user.id
  const event=(cmd.action==='issue'||cmd.action==='revoke'?'pat.':'totp.')+cmd.action
  let target=''
  try{
    let response:object={}
    if(cmd.action==='revoke'){
      await revokeToken(client,id,cmd.id)
      target='#'+cmd.id
    }else{
      const box=await reauthenticate(client,user,cmd.password,cmd.action==='enable'?'':cmd.code)
      if(cmd.action==='issue'){
        const result=await issueToken(client,id,cmd.label,cmd.scope,cmd.days)
        target='#'+result.id+' · '+cmd.scope
        response=result
      }else if(cmd.action==='begin'){
        const {secret,uri}=await begin(client,id,user.email)
        response={secret,qr:await QRCode.toDataURL(uri,{margin:2,width:240})}
      }else if(cmd.action==='enable'){
        response={codes:await enable(client,id,cmd.code,auth.sid)}
      }else{
        response={codes:await changeFactor(client,id,box,cmd.action==='disable')}
      }
    }
    await audit(client,id,event,'success',target)
    return noStoreJson(response)
  }catch(e){
    await audit(client,id,event,e instanceof SecurityError?'denied':'failure')
    return e instanceof SecurityError?noStoreJson({error:e.message},e.message==='limited'?429:403):
      noStoreJson({error:'storage'},500)
  }
}
