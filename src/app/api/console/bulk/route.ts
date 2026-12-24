import { audited } from '@/lib/security/request'
import { requireConsoleApi,noStoreJson } from '@/lib/console-auth'
import { bulkRequestSchema,canRunBulk,executeBulkOperation } from '@/lib/bulk'

async function handlePOST(request:Request){
  const auth=await requireConsoleApi(request)
  if(!auth.ok)return auth.response
  const parsed=bulkRequestSchema.safeParse(await request.json().catch(()=>null))
  if(!parsed.success)return noStoreJson({error:parsed.error.issues[0]?.message},400)
  const input=parsed.data
  if(!canRunBulk(auth.user,input.collection) || (input.collection==='users' && input.action==='delete'))return noStoreJson({error:'Forbidden'},403)
  return noStoreJson(await executeBulkOperation(auth.payload,auth.user,input))
}

export const POST=audited('bulk',handlePOST)
