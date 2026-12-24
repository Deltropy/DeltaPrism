import { audited,identify } from '@/lib/security/request'
import { cms } from '@/lib/public-content'
import { isAdminUser } from '@/lib/access'
import { manage } from '@/lib/landing/releases'
import { ReleaseError } from '@/lib/landing/state'

async function handlePOST(request:Request){
  const fail=(error:string,status:number)=>Response.json({error},{status})
  if(request.headers.get('x-admin-landings')!=='1' || request.headers.get('sec-fetch-site')==='cross-site')
    return fail('Use the admin panel',403)
  const client=await cms()
  if(!client) return fail('Database unavailable',503)
  const {user}=await client.auth({headers:request.headers})
    if(user)identify(request,client,Number(user.id))
  if(user?.collection!=='users' || !isAdminUser(user)) return fail('Admin only',403)
  try {
    return Response.json(await manage(client,await request.json().catch(()=>null)),{headers:{'cache-control':'no-store'}})
  } catch(error) {
    if(error instanceof ReleaseError) return fail(error.message,400)
    client.logger.error(error)
    return fail('Release operation failed',500)
  }
}

export const POST=audited('landings',handlePOST)
