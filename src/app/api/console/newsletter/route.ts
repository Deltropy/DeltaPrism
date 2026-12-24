import { audited } from '@/lib/security/request'
import { requireConsoleApi, noStoreJson } from '@/lib/console-auth'
import { catalog, IssueError, operation, prepare } from '@/lib/newsletter/catalog'
import { history, sendBatch, markBounce } from '@/lib/newsletter/delivery'

function failure(error:unknown){
  return error instanceof IssueError?noStoreJson({error:error.message},409):noStoreJson({error:'storage'},500)
}
export async function GET(request:Request){
  const auth=await requireConsoleApi(request,{adminOnly:true})
  if(!auth.ok)return auth.response
  try{
    const id=new URL(request.url).searchParams.get('id')
    if(id!==null && !/^[1-9]\d*$/.test(id))return noStoreJson({error:'invalid'},400)
    return noStoreJson(id?await history(auth.payload,Number(id)):await catalog(auth.payload))
  }catch(error){return failure(error)}
}

async function handlePOST(request:Request){
  const auth=await requireConsoleApi(request,{adminOnly:true})
  if(!auth.ok)return auth.response
  const parsed=operation.safeParse(await request.json().catch(()=>null))
  if(!parsed.success)return noStoreJson({error:'invalid'},400)
  const input=parsed.data
  const client=auth.payload
  const user=auth.user.id
  try{
    const collection='subscriber-groups'
    if(input.action==='group'){
      const data={name:input.name,subscriberIds:[...new Set(input.subscriberIds)]}
      if(data.subscriberIds.length){
        const {totalDocs}=await client.count({collection:'subscribers',where:{id:{in:data.subscriberIds}}})
        if(totalDocs!==data.subscriberIds.length)throw new IssueError('group')
      }
      const result=input.id?await client.update({collection,id:input.id,data}):await client.create({collection,data})
      return noStoreJson({id:result.id})
    }
    if(input.action==='remove'){
      await client.delete({collection,id:input.id})
      return noStoreJson({ok:true})
    }
    if(input.action==='prepare')return noStoreJson({id:await prepare(client,input,user)})
    if(input.action==='bounce')await markBounce(client,input.id,input.attempt)
    else await sendBatch(client,input.id,user,input.action==='retry'?input.attempts:undefined)
    return noStoreJson(await history(client,input.id))
  }catch(error){return failure(error)}
}

export const POST=audited('newsletter',handlePOST)
