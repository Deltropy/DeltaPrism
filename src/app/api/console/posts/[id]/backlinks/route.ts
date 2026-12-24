import { noStoreJson, requireConsoleApi } from '@/lib/console-auth'
import { vaultBody } from '@/lib/content/vault-body'
import { articles } from '@/lib/public-content'

export async function GET(request:Request,{params}:{params:Promise<{id:string}>}){
  const auth=await requireConsoleApi(request)
  if(!auth.ok)return auth.response
  const id=Number((await params).id)
  if(!Number.isSafeInteger(id) || id<1)return noStoreJson({error:'Invalid id'},400)
  const post=await auth.payload.findByID({collection:'posts',id,depth:0,draft:false,disableErrors:true,select:{slug:true}})
  if(!post?.slug)return noStoreJson({items:[]})
  const {backlinks}=await vaultBody(auth.payload,post.slug,articles())
  return noStoreJson({items:backlinks})
}
