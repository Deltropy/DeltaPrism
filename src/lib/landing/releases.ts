import { createHash } from 'node:crypto'
import { sql } from '@payloadcms/db-postgres'
import type { Payload,PayloadRequest } from 'payload'
import { z } from 'zod'
import { demo } from '../preset'
import type { Product } from '../products'
import { artifact,change,describe,id,ReleaseError,slug,transition } from './state'

const request=z.union([change,z.object({action:z.literal('upload'),artifact}),
  z.object({action:z.literal('list'),slug:slug.optional()}),z.object({action:z.literal('preview'),id})])
const base={collection:'landing-releases',depth:0,select:{script:false,css:false}} as const
const identity=(product:Product)=>String(product.id || product.slug)
const whereProduct=(product:Product)=>({slug:{equals:product.slug},productId:{equals:identity(product)}})
type Req=Pick<PayloadRequest,'transactionID'>

export async function activeRelease(client:Payload,product:Product){
  const result=await client.find({...base,limit:1,sort:['-publishAt','-id'],
    where:{...whereProduct(product),retired:{equals:false},publishAt:{less_than_equal:new Date().toISOString()}}})
  return result.docs[0]
}

export async function lookup(client:Payload,id:number,req?:Req){
  return client.findByID({...base,id,req,disableErrors:true})
}

export async function catalog(client:Payload,req?:Req){
  return (await client.findGlobal({slug:'site-settings',depth:0,req})).products || []
}

async function versions(client:Payload,product:Product,req?:Req){
  return (await client.find({...base,where:whereProduct(product),sort:'-id',pagination:false,req})).docs
}

export async function manage(client:Payload,input:unknown){
  const parsed=request.safeParse(input)
  if(!parsed.success) throw new ReleaseError('Invalid action, version, package or time zone')
  const args=parsed.data
  if(args.action==='list'){
    const products=await catalog(client)
    const product=args.slug?products.find(p=>p.slug===args.slug):products[0]
    if(args.slug && !product) throw new ReleaseError('Unknown product')
    return {products:products.map(({slug,name})=>({slug,name})),slug:product?.slug,
      versions:product?describe(await versions(client,product),Date.now()):[]}
  }
  const transactionID=await client.db.beginTransaction()
  if(transactionID==null) throw Error('Transaction required')
  const req={transactionID}
  try {
    const db=client.db.sessions?.[String(transactionID)]?.db
    if(!db || typeof db!=='object' || !('execute' in db) || typeof db.execute!=='function') throw Error('Transaction unavailable')
    await db.execute(demo ? sql`LOCK TABLE public.landing_releases IN SHARE ROW EXCLUSIVE MODE`
      : sql`LOCK TABLE prism.landing_releases IN SHARE ROW EXCLUSIVE MODE`)
    const current='id' in args ? await lookup(client,args.id,req):null
    const name=args.action==='upload'?args.artifact.slug:current?.slug
    const product=(await catalog(client,req)).find(p=>p.slug===name)
    if(!product || (current && current.productId!==identity(product))) throw new ReleaseError('Product or version unavailable')
    const rows=await versions(client,product,req)
    let target=current?.id
    if(args.action==='upload'){
      const json=JSON.stringify(args.artifact)
      if(Buffer.byteLength(json)>4*1024*1024) throw new ReleaseError('Max package size 4 MiB')
      const {api,...data}=args.artifact
      if(rows.some(v=>v.version===data.version)) throw new ReleaseError('Version already exists')
      const productId=identity(product)
      const created=await client.create({collection:base.collection,req,data:{...data,productId,
        releaseKey:[name,productId,data.version].join('/'),digest:createHash('sha256').update(json).digest('hex')}})
      target=created.id
    } else if(args.action!=='preview'){
      for(const {id,...data} of transition(rows,args,Date.now())){
        await client.update({collection:base.collection,req,id,data})
      }
    }
    const result=describe(await versions(client,product,req),Date.now()).find(v=>v.id===target)
    await client.db.commitTransaction(transactionID)
    return result
  } catch(error) {
    await client.db.rollbackTransaction(transactionID)
    throw error
  }
}
