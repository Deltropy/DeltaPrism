import { LandingPanel } from '@/components/console/fields/landing-panel'
import { isAdminUser } from '@/lib/access'
import { notFound } from 'next/navigation'
import { BULK_COLLECTIONS,canRunBulk } from '@/lib/bulk'
import { getConsoleSession } from '@/lib/console-auth'
import { LibraryList } from '@/components/console/library-list'

function row(doc:Record<string,unknown>){
  const first=(...keys:string[])=>String(keys.map(k=>doc[k]).find(v=>typeof v==='string' && v.trim()) || '')
  const flag=['active','published','listed'].find(k=>typeof doc[k]==='boolean')
  return {
    id:Number(doc.id),
    title:first('title','name','email','content','filename','from','slug').slice(0,150) || '#'+doc.id,
    info:first('slug','role','position','to','locale','directory','mimeType','category'),
    status:first('_status','approvalStatus') || (flag?doc[flag]?flag:'inactive':''),
    date:first('updatedAt').slice(0,10),
  }
}

export default async function Page({params}:{params:Promise<{collection:string}>}){
  const {collection:key}=await params
  const collection=BULK_COLLECTIONS.find(k=>k===key)
  const session=await getConsoleSession()
  if(key==='landing-releases' && isAdminUser(session?.user))return <LandingPanel/>
  if(!session || !collection || !canRunBulk(session.user,collection))notFound()
  const {docs}=await session.payload.find({
    collection,depth:0,pagination:false,sort:'-updatedAt',draft:['posts','pages','studies'].includes(collection),
  })
  const members=collection==='posts'?(await session.payload.find({
    collection:'members',depth:0,pagination:false,select:{name:true},
  })).docs.map(({id,name})=>({id,name})):[]
  return <LibraryList key={key} collection={collection} rows={docs.map(doc=>row({...doc}))} members={members}/>
}
