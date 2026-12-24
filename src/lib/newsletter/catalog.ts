import type { Payload } from 'payload'
import { z } from 'zod'
import { visiblePosts } from '../posts-visibility'
import { wantsPost } from '../subscription-preferences'
import type { Post, Subscriber } from '@/payload-types'

const id=z.number().int().positive()
export const operation=z.discriminatedUnion('action',[
  z.object({action:z.literal('group'),id:id.optional(),name:z.string().trim().min(1).max(80),
    subscriberIds:z.array(id).max(50000)}),
  z.object({action:z.literal('remove'),id}),
  z.object({action:z.literal('prepare'),key:z.string().uuid(),subject:z.string().trim().min(1).max(160).regex(/^[^\r\n]+$/),
    intro:z.string().trim().max(5000),posts:z.array(id).min(1).max(30),group:id.nullable()}),
  z.object({action:z.literal('send'),id}),
  z.object({action:z.literal('retry'),id,attempts:z.array(id).min(1).max(5)}),
  z.object({action:z.literal('bounce'),id,attempt:id}),
])
type Prepare=Extract<z.infer<typeof operation>,{action:'prepare'}>
export class IssueError extends Error {}

function localized(value:unknown){
  if(typeof value==='string')return {en:value,zh:value}
  const map=(value || {}) as Record<string,string>
  return {en:map.en || map['zh-CN'] || '',zh:map['zh-CN'] || map.en || ''}
}

export async function stories(client:Payload, ids?:number[]){
  const {docs}=await client.find({
    collection:'posts',draft:false,locale:'all',depth:0,pagination:false,sort:'-publishedAt',
    where:{...visiblePosts(),...(ids?{id:{in:ids}}:{})},
    select:{slug:true,title:true,excerpt:true,category:true,featured:true,passwordProtected:true},
  })
  return docs.filter(p=>!p.passwordProtected).map(p=>({
    id:p.id,slug:p.slug,title:localized(p.title),excerpt:localized(p.excerpt),
    category:p.category,featured:!!p.featured,
  }))
}
export type Story=Awaited<ReturnType<typeof stories>>[number]
export type Snapshot={
  group:number|null;intro:string;posts:Story[]
  recipients:{id:number;email:string;stories:number[]}[]
}

export function eligible(sub:Subscriber,posts:Pick<Post,'id'|'category'|'featured'>[],members?:Set<number>){
  if(!sub.active || (members && !members.has(sub.id)))return []
  return posts.filter(post=>wantsPost(sub,post)).map(post=>post.id)
}

export async function catalog(client:Payload){
  const [posts,groups,subscribers,issues]=await Promise.all([
    stories(client),
    client.find({collection:'subscriber-groups',pagination:false,sort:'name'}),
    client.find({collection:'subscribers',pagination:false,depth:0,sort:'email',
      select:{email:true,locale:true,active:true}}),
    client.find({collection:'newsletter-issues',pagination:false,sort:'-id',select:{subject:true,audience:true,createdAt:true}}),
  ])
  return {posts,groups:groups.docs.map(g=>({id:g.id,name:g.name,subscriberIds:g.subscriberIds as number[]})),
    subscribers:subscribers.docs,issues:issues.docs}
}

export async function prepare(client:Payload,input:Prepare,userId:number){
  const previous=await client.find({collection:'newsletter-issues',where:{requestKey:{equals:input.key}},limit:1})
  if(previous.docs.length)return previous.docs[0].id
  const group=input.group?await client.findByID({collection:'subscriber-groups',id:input.group,disableErrors:true}):null
  if(input.group && !group)throw new IssueError('group')
  const ids=new Set(input.posts)
  const available=await stories(client,input.posts)
  if(available.length!==ids.size)throw new IssueError('posts')
  const posts=[...ids].map(id=>available.find(post=>post.id===id)!)
  const members=group?new Set(group.subscriberIds as number[]):undefined
  const {docs}=await client.find({collection:'subscribers',depth:0,pagination:false,
    where:{active:{equals:true}},sort:'id'})
  const recipients=docs.flatMap(sub=>{
    const matched=eligible(sub,posts,members)
    return matched.length?[{id:sub.id,email:sub.email,stories:matched}]:[]
  })
  if(!recipients.length)throw new IssueError('empty')
  const snapshot:Snapshot={posts,recipients,group:input.group,intro:input.intro}
  const issue=await client.create({collection:'newsletter-issues',data:{
    requestKey:input.key,subject:input.subject,audience:group?.name || 'All',createdBy:userId,snapshot,
  }})
  return issue.id
}
