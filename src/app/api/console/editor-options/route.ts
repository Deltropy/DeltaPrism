import { noStoreJson, requireConsoleApi } from '@/lib/console-auth'
import { visiblePosts } from '@/lib/posts-visibility'

export async function GET(request:Request){
  const auth=await requireConsoleApi(request)
  if(!auth.ok)return auth.response
  const base={depth:0,pagination:false} as const
  const [members,notes,media]=await Promise.all([
    auth.payload.find({...base,collection:'members',sort:'priority',select:{name:true}}),
    auth.payload.find({...base,collection:'posts',draft:false,locale:'all',where:visiblePosts(),
      select:{slug:true,title:true,aliases:true,vaultPath:true}}),
    auth.payload.find({...base,collection:'media',sort:'-createdAt',
      select:{url:true,filename:true,alt:true,mimeType:true,vaultPath:true}}),
  ])
  return noStoreJson({
    members:members.docs.map(({id,name})=>({id,name})),
    notes:notes.docs.map(note=>({
      slug:note.slug,path:note.vaultPath || note.slug+'.md',url:'/news/'+encodeURIComponent(note.slug),
      aliases:[note.slug,...(note.aliases || []),...Object.values(note.title || {}).filter(t=>typeof t==='string' && t)],
    })),
    media:media.docs.flatMap(m=>m.filename && m.url?[{
      id:m.id,path:m.vaultPath || m.filename,aliases:[m.filename],url:m.url,filename:m.filename,
      mime:m.mimeType || '',alt:m.alt || undefined,
    }]:[]),
  })
}
