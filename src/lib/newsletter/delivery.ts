import type { Payload } from 'payload'
import type { NewsletterAttempt, Subscriber } from '@/payload-types'
import { emailBrand, renderEmail, type EmailBrand } from '../email-template'
import { mailer, removal } from '../mailer'
import { siteUrl } from '../preset'
import { preferencesUrl } from '../subscription-link'
import { eligible, IssueError, stories, type Snapshot, type Story } from './catalog'

const collection='newsletter-attempts'
export function failureInfo(err:unknown){
  const {code,responseCode,command}=(err || {}) as {code?:string;responseCode?:number;command?:string}
  const bounce=command==='RCPT TO' && Number(responseCode)>=500 && Number(responseCode)<600
  const safeCode=code && /^[A-Z0-9_]{1,30}$/.test(code)?code:'SMTP'
  return {state:bounce?'bounced':'failed',detail:safeCode+(Number.isInteger(responseCode)?' '+responseCode:'')}
}

export function digestMessage(brand:EmailBrand,subject:string,intro:string,posts:Story[],sub:Subscriber){
  const zh=sub.locale?.startsWith('zh')
  const locale=zh?'zh':'en'
  const content=renderEmail(brand,{
    locale,title:subject,preheader:intro.slice(0,120) || subject,paragraphs:[intro],
    stories:posts.map(p=>({title:p.title[locale] || p.slug,excerpt:p.excerpt[locale],
      url:brand.url+'/news/'+encodeURIComponent(p.slug)})),
    eyebrow:zh?'邮件简报':'Newsletter',
    reason:zh?'你订阅了本站的邮件通知。':'You subscribed to updates from this site.',
    preferencesUrl:preferencesUrl(brand.url,sub),
    unsubscribe:{label:zh?'退订':'Unsubscribe',url:brand.url+'/api/subscribe?id='+sub.id+'&remove='+removal(sub.id,sub.email)},
  })
  return {subject,...content}
}

export async function history(client:Payload,id:number){
  const issue=await client.findByID({collection:'newsletter-issues',id,disableErrors:true})
  if(!issue)throw new IssueError('missing')
  const snapshot=issue.snapshot as unknown as Snapshot
  const {docs}=await client.find({collection,where:{issueId:{equals:id}},sort:'-id',pagination:false})
  const attempts=new Map<number,NewsletterAttempt[]>()
  for(const row of docs){
    if(!attempts.has(row.subscriberId))attempts.set(row.subscriberId,[])
    attempts.get(row.subscriberId)!.push(row)
  }
  const recipients=snapshot.recipients.map(r=>{
    const records=attempts.get(r.id) || []
    return {...r,records,state:records[0]?.state || 'queued'}
  })
  return {...snapshot,id,subject:issue.subject,audience:issue.audience,createdAt:issue.createdAt,recipients}
}
export type History=Awaited<ReturnType<typeof history>>

export async function markBounce(client:Payload,id:number,attempt:number){
  const current=await history(client,id)
  const row=current.recipients.find(r=>r.records[0]?.id===attempt)
  if(row?.state!=='accepted')throw new IssueError('stale')
  await client.update({collection,id:attempt,data:{state:'bounced',detail:'DSN'}})
}

// One bounded HTTP batch at a time. A unique key is claimed before SMTP, including on retries.
export async function sendBatch(client:Payload,id:number,operatorId:number,retry?:number[]){
  const issue=await history(client,id)
  const batch=issue.recipients.filter(r=>retry
    ? ['failed','bounced'].includes(r.state) && retry.includes(r.records[0]?.id)
    : r.state==='queued').slice(0,5)
  if(!batch.length)throw new IssueError('stale')
  const send=await mailer(client)
  if(!send)throw new IssueError('smtp')
  const [settings,live,group]=await Promise.all([
    client.findGlobal({slug:'site-settings',depth:0}),
    stories(client,issue.posts.map(p=>p.id)),
    issue.group?client.findByID({collection:'subscriber-groups',id:issue.group,disableErrors:true}):null,
  ])
  const members=issue.group?new Set((group?.subscriberIds || []) as number[]):undefined
  const brand=emailBrand(settings,siteUrl(settings))
  await Promise.all(batch.map(async r=>{
    const sub=await client.findByID({collection:'subscribers',id:r.id,depth:0,disableErrors:true})
    const allowed=sub && sub.email===r.email?eligible(sub,live,members):[]
    const posts=issue.posts.filter(p=>allowed.includes(p.id) && r.stories.includes(p.id) &&
      live.some(now=>now.id===p.id && now.slug===p.slug))
    const attemptKey=[id,r.id,r.records[0]?.id || 0].join(':')
    const attempt=await client.create({collection,data:{
      issueId:id,subscriberId:r.id,operatorId,attemptKey,state:posts.length?'sending':'skipped',
    }}).catch(async error=>{
      if((await client.count({collection,where:{attemptKey:{equals:attemptKey}}})).totalDocs)return null
      throw error
    })
    if(!attempt || !sub || !posts.length)return
    let result
    try{
      const info=await send(sub.email,digestMessage(brand,issue.subject,issue.intro,posts,sub))
      result={state:'accepted',messageId:info.messageId}
    }catch(error){result=failureInfo(error)}
    // Never treat a database error after SMTP acceptance as a retryable SMTP failure.
    await client.update({collection,id:attempt.id,data:result})
  }))
}
