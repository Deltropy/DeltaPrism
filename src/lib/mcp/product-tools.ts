import { registerLandingTools } from './landing-tools'
import { createHash } from 'node:crypto'
import { sql } from '@payloadcms/db-postgres'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { Payload } from 'payload'
import { z } from 'zod'
import { demo } from '../preset'
import { type Product } from '../products'

const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const text = z.string().nullable().optional()
const scene = z.object({
  kind:z.enum(['hero','text','story','radar','research','evidence','setup','native']),
  heading:text,headingZh:text,body:text,bodyZh:text,image:text,label:text,labelZh:text,href:text,
}).strict()
const product = z.object({
  slug,name:z.string().trim().min(1),live:z.boolean(),listed:z.boolean(),isNew:z.boolean().optional(),
  publishAt:z.string().datetime({offset:true}).nullable().optional(),
  summary:text,summaryZh:text,action:text,actionZh:text,url:text,scenes:z.array(scene),
}).strict()
const change = z.object({
  slug,operation:z.enum(['create','update','delete']),
  expectedRevision:z.string().min(1).describe('Use "new" for creation or the revision returned by products_get.'),
  product:product.optional(),apply:z.boolean().default(false).describe('Default validates in a rolled-back transaction. Set true to commit.'),
})

export function productFile(row:Product) {
  const {id,previousRelease,scenes,...rest}=row
  const data=product.parse({...rest,live:!!row.live,listed:!!row.listed,
    scenes:(scenes || []).map(({id,...fields})=>fields)})
  const revision=createHash('sha256').update(JSON.stringify(data)).digest('hex')
  return {revision,product:data}
}

async function applyProduct(payload:Payload,args:z.infer<typeof change>) {
  const transactionID=await payload.db.beginTransaction()
  if(transactionID==null) throw Error('A database transaction is required.')
  const req={transactionID}
  try {
    // All products share a single global. Serialize read-modify-write even on an empty instance.
    const db=payload.db.sessions?.[String(transactionID)]?.db
    if(!db || typeof db!=='object' || !('execute' in db) || typeof db.execute!=='function')
      throw Error('PostgreSQL transaction unavailable.')
    await db.execute(demo ? sql`LOCK TABLE public.site_settings IN SHARE ROW EXCLUSIVE MODE`
      : sql`LOCK TABLE prism.site_settings IN SHARE ROW EXCLUSIVE MODE`)
    const current=await payload.findGlobal({slug:'site-settings',depth:0,req})
    const rows=[...(current.products || [])]
    const index=rows.findIndex(row=>row.slug===args.slug)
    const before=index<0 ? null : productFile(rows[index])
    if((args.operation==='create') !== !before || args.expectedRevision!==(before?.revision ?? 'new'))
      throw Error('Revision conflict. Read products_get again before applying changes.')
    if(args.operation==='delete') {
      if(args.product) throw Error('Do not supply product for delete.')
      rows.splice(index,1)
    } else {
      if(!args.product || args.product.slug!==args.slug) throw Error('Supply a product matching the target slug.')
      if(index<0) rows.push(args.product)
      else rows[index]={...args.product,id:rows[index].id}
    }
    const saved=await payload.updateGlobal({slug:'site-settings',depth:0,req,data:{products:rows}})
    const result=saved.products?.find(row=>row.slug===args.slug)
    const after=result ? productFile(result) : null
    if(args.apply) await payload.db.commitTransaction(transactionID)
    else await payload.db.rollbackTransaction(transactionID)
    return {applied:args.apply,before,after}
  } catch(error) {
    await payload.db.rollbackTransaction(transactionID)
    throw error
  }
}

async function respond(run:()=>Promise<unknown>) {
  try {
    return {content:[{type:'text' as const,text:JSON.stringify(await run())}]}
  } catch(e) {
    return {isError:true,content:[{type:'text' as const,text:e instanceof Error ? e.message : 'Product operation failed'}]}
  }
}

export function registerProductTools(server:McpServer,payload:Payload) {
  registerLandingTools(server,payload)
  server.registerTool('products_get',{
    description:'Read one editable landing page with its revision, or list all products including drafts.',
    inputSchema:{slug:slug.optional()},annotations:{readOnlyHint:true},
  },({slug})=>respond(async()=>{
    const rows=(await payload.findGlobal({slug:'site-settings',depth:0})).products || []
    if(!slug) return rows.map(row=>({slug:row.slug,name:row.name,live:row.live,publishAt:row.publishAt,revision:productFile(row).revision}))
    const row=rows.find(item=>item.slug===slug)
    if(!row) throw Error('Product not found.')
    return productFile(row)
  }))
  server.registerTool('products_apply',{
    description:'Create, replace or delete one product page. Preview first. Use ISO 8601 publishAt with time zone and live=true to schedule.',
    inputSchema:change.shape,annotations:{destructiveHint:true},
  },args=>respond(()=>applyProduct(payload,args)))
}
