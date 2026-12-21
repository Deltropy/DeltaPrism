import { cms, settings } from '@/lib/public-content'
import { isAdminUser } from '@/lib/access'
import { liveProducts } from '@/lib/products'
import { demo } from '@/lib/preset'
import { activeRelease, lookup } from '@/lib/landing/releases'

export async function GET(request:Request,{params}:{params:Promise<{id:string;file:string}>}){
  const {id,file}=await params
  const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Cross-Origin-Resource-Policy':'same-origin'}
  const missing=()=>new Response(null,{status:404,headers})
  if(!/^[1-9]\d{0,9}$/.test(id) || Number(id)>2147483647 || !['page.js','page.css'].includes(file)) return missing()
  const client=await cms()
  if(!client) return missing()
  const version=await lookup(client,Number(id))
  if(!version || version.externalUrl) return missing()
  const product=liveProducts(await settings(),demo).find(p=>p.slug===version.slug)
  if(!product || (await activeRelease(client,product))?.id!==version.id){
    const {user}=await client.auth({headers:request.headers})
    if(user?.collection!=='users'||!isAdminUser(user)) return missing()
  }
  const row=await client.findByID({collection:'landing-releases',id:version.id,showHiddenFields:true,depth:0})
  const js=file==='page.js'
  return new Response(js?row.script:row.css,{headers:{...headers,'Content-Type':js?'text/javascript; charset=utf-8':'text/css; charset=utf-8'}})
}
