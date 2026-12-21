import type { Payload, Where } from 'payload'
import { emailBrand, renderEmail } from './email-template'
import { mailer, removal } from './mailer'
import { preferencesUrl } from './subscription-link'
import { siteUrl } from './preset'

export type Audience = 'users' | 'subscribers'
export type Recipient = {id:number;email:string}

export function validSelection(ids:unknown): ids is number[] {
  return Array.isArray(ids) && ids.length>0 && ids.every(id=>Number.isSafeInteger(id) && id>0)
}

export async function recipients(client:Payload, group:Audience, ids?:number[]):Promise<(Recipient & {locale?:string|null;requested?:string|null})[]> {
  const match:Where = ids ? {id:{in:ids}} : {}
  const shared = {depth:0,pagination:false,sort:'id'} as const
  if (group==='users') {
    const {docs} = await client.find({...shared,collection:'users',select:{email:true},
      where:{...match,approvalStatus:{equals:'approved'}}})
    return docs
  }
  const {docs} = await client.find({...shared,collection:'subscribers',select:{email:true,locale:true,requested:true},
    where:{...match,active:{equals:true}}})
  return docs
}

export async function deliverManual(client:Payload, group:Audience, targets:Recipient[], subject:string, body:string) {
  const send = await mailer(client)
  if (!send) return null
  const site = await client.findGlobal({slug:'site-settings',depth:0})
  const base = siteUrl(site)
  const brand = emailBrand(site,base)
  const current = await recipients(client,group,targets.map(r=>r.id))
  const results = await Promise.all(targets.map(async target=>{
    const row = current.find(r=>r.id===target.id && r.email===target.email)
    if (!row) return 'skipped'
    const sub = group==='subscribers' ? row : null
    const zh = sub?.locale?.startsWith('zh') ?? /[\u3400-\u9fff]/.test(subject+body)
    try {
      const content = renderEmail(brand,{
        locale:zh?'zh':'en',title:subject,preheader:body.slice(0,120),paragraphs:[body],
        eyebrow:brand.name,
        reason:sub ? (zh?'你订阅了本站的邮件通知。':'You subscribed to updates from this site.')
          : (zh?'你在本站注册了账号。':'You have an account on this site.'),
        preferencesUrl:sub ? preferencesUrl(base,sub) : undefined,
        unsubscribe:sub ? {label:zh?'退订':'Unsubscribe',url:base+'/api/subscribe?id='+sub.id+'&remove='+removal(sub.id,sub.email)} : undefined,
      })
      await send(row.email,{subject,...content})
      return 'accepted'
    } catch {
      client.logger.error({group,recipientId:row.id},'Manual email delivery failed')
      return 'failed'
    }
  }))
  return {
    accepted:results.filter(x=>x==='accepted').length,skipped:results.filter(x=>x==='skipped').length,
    failed:targets.filter((_,i)=>results[i]==='failed').map(r=>r.email),
  }
}
