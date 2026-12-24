import { audited,identify } from '@/lib/security/request'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { isStaffUser } from '@/lib/access'
import { locked,schedule,useSaved } from '@/lib/vault/jobs'
import { source } from '@/lib/vault/archive'
import { hash,uploadFile,limit,VaultError } from '@/lib/vault/files'
import { planVault } from '@/lib/vault/sync'
import { exportVault } from '@/lib/vault/storage'

export const runtime='nodejs'

async function handlePOST(request:Request) {
  const error=(message:string,status=400)=>Response.json({error:message},{status})
  if (request.headers.get('x-vault-request')!=='1' || request.headers.get('sec-fetch-site')==='cross-site')
    return error('请从站内后台访问',403)
  const client=await getPayload({config})
  const {user}=await client.auth({headers:request.headers})
    if(user)identify(request,client,Number(user.id))
  if (!user || user.collection!=='users' || !isStaffUser(user)) return error('请先登录后台',401)
  const action=new URL(request.url).searchParams.get('action')
  const apply=action==='apply'
  try {
    if (action==='export') {
      const form=await request.formData().catch(()=>null)
      const requested=form?.get('locale') || new URL(request.url).searchParams.get('locale')
      const locale=requested==='en'||requested==='zh-CN' ? requested : undefined
      const bytes=await exportVault(client,{locale})
      return new Response(new Uint8Array(bytes),{headers:{
        'Content-Type':'application/zip','Cache-Control':'private, no-store',
        'Content-Disposition':'attachment; filename="DeltaPrism-Vault.zip"',
      }})
    }
    const length=Number(request.headers.get('content-length'))
    if (!length || length>limit+1024*1024) return error('单次上传不超过 64 MB',413)
    if (action && ['status','save','run','remove'].includes(action)) {
      const form=await request.formData()
      const operation=()=>schedule(client,user.id,action,form)
      const result=action==='status' ? await operation() : await locked(client,operation)
      return Response.json(result,{headers:{'Cache-Control':'private, no-store'}})
    }
    if (!apply && action!=='preview' && action!=='asset') return error('未知操作')
    const form=await request.formData()
    await useSaved(client,user.id,form)
    const files=await source(form)
    if (action==='asset') {
      const path=String(form.get('path'))
      const bytes=files.get(path)
      if (!bytes || hash(bytes)!==form.get('digest')) return error('附件已变化，请重新预览',409)
      const file=await uploadFile(path,bytes)
      return new Response(new Uint8Array(bytes),{headers:{
        'Content-Type':file.mimetype,'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',
      }})
    }
    const result=apply ? await locked(client,async()=>{
      const job=await planVault(client,files)
      return job.apply(String(form.get('token')),JSON.parse(String(form.get('choices') || '{}')),form.get('media')==='yes')
    }) : (await planVault(client,files)).plan
    return Response.json(result,{headers:{'Cache-Control':'private, no-store'}})
  } catch (e) {
    if (e instanceof VaultError) return error(e.message)
    console.error('Vault operation failed',e instanceof Error ? e.message : 'unknown error')
    return error(apply?'写入中断，请重新预览以核对已完成的项目':'读取失败，请检查来源和服务器日志',500)
  }
}

export const POST=audited('vault',handlePOST)
