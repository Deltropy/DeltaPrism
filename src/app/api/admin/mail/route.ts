import { audited,identify } from '@/lib/security/request'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { isAdminUser } from '@/lib/access'
import { deliverManual, recipients, validSelection, type Recipient } from '@/lib/manual-mail'

export const runtime = 'nodejs'
async function handlePOST(request:Request) {
  const fail=(error:string,status=400)=>Response.json({error},{status})
  if(request.headers.get('x-admin-mail')!=='1' || request.headers.get('sec-fetch-site')==='cross-site')
    return fail('请使用站内后台 / Use the admin panel',403)
  const client=await getPayload({config})
  const {user}=await client.auth({headers:request.headers})
    if(user)identify(request,client,Number(user.id))
  if(user?.collection!=='users' || !isAdminUser(user)) return fail('仅管理员可发送 / Admin only',403)
  const data=await request.json().catch(()=>null)
  const group=data?.group
  if(group!=='users' && group!=='subscribers') return fail('Invalid audience')
  if(data.action==='preview') {
    if(data.all!==true && !validSelection(data.ids)) return fail('请选择收件人 / Select recipients')
    const rows=await recipients(client,group,data.all===true ? undefined : data.ids)
    return Response.json({targets:rows.map(({id,email})=>({id,email}))},{headers:{'cache-control':'no-store'}})
  }
  const targets:Recipient[]=data.targets
  if(data.action!=='send' || !Array.isArray(targets) || targets.length>5 ||
    !validSelection(targets.map(r=>r?.id)) || new Set(targets.map(r=>r.email)).size!==targets.length)
    return fail('Invalid recipients')
  const subject=typeof data.subject==='string'?data.subject.trim():''
  const body=typeof data.body==='string'?data.body.trim():''
  if(!subject || subject.length>160 || /[\r\n]/.test(subject) || !body || body.length>20000)
    return fail('请检查主题与正文 / Check subject and body')
  const result=await deliverManual(client,group,targets,subject,body)
  if(!result) return fail('请先启用并配置邮件服务 / Enable and configure SMTP first',503)
  client.logger.info({admin:user.id,group,accepted:result.accepted,skipped:result.skipped,failed:result.failed.length},'Manual mail batch')
  return Response.json(result)
}

export const POST=audited('mail',handlePOST)
