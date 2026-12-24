import { audited } from '@/lib/security/request'
import { z } from 'zod'
import { noStoreJson, requireConsoleApi } from '@/lib/console-auth'
import { replayWebhook } from '@/lib/webhooks'
import type { PushPayload } from '@/lib/push'

const query = z.object({
  event: z.enum(['all','post.published','announcement.published']).default('all'),
  state: z.enum(['all','success','failed','pending']).default('all'),
  page: z.coerce.number().int().positive().max(1000000).default(1),
})
const replay = z.object({id:z.number().int().positive()}).strict()
const collection = 'webhook-deliveries'

export async function GET(request: Request) {
  const auth = await requireConsoleApi(request, {adminOnly:true})
  if (!auth.ok) return auth.response
  const filter = query.safeParse(Object.fromEntries(new URL(request.url).searchParams))
  if (!filter.success) return noStoreJson({error:'Invalid filters'},400)
  const { event, state, page } = filter.data
  const result = await auth.payload.find({
    collection, page, limit: 15, sort:'-id', depth:0,
    where: {
      ...(event==='all'?{}:{event:{equals:event}}),
      ...(state==='all'?{}:{state:{equals:state}}),
    },
  })
  const failed = result.docs.filter(row=>row.state==='failed').map(row=>row.id)
  const retries = failed.length ? (await auth.payload.find({
    collection, pagination:false, select:{retryOf:true}, where:{retryOf:{in:failed}},
  })).docs : []
  const items = result.docs.map(row=>{
    const {id,hookName,channel,state,httpStatus,elapsedMs,responseText,failure,retryOf,createdAt}=row
    const event = row.snapshot as unknown as PushPayload
    return {id,hookName,channel,state,httpStatus,elapsedMs,responseText,failure,retryOf,createdAt,
      event, retriedBy:retries.find(child=>child.retryOf===id)?.id}
  })
  return noStoreJson({items,totalPages:result.totalPages,total:result.totalDocs})
}

async function handlePOST(request: Request) {
  const auth = await requireConsoleApi(request, {adminOnly:true})
  if (!auth.ok) return auth.response
  const input = replay.safeParse(await request.json().catch(()=>null))
  if (!input.success) return noStoreJson({error:'Invalid delivery'},400)
  const result = await replayWebhook(auth.payload,input.data.id)
  return noStoreJson({result},result==='success'||result==='failed'?200:409)
}

export const POST=audited('deliveries',handlePOST)
