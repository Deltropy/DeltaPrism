import { demo } from '@/lib/preset'
import { TileHome } from '@/components/home/tile-home'
import React from 'react'
import { PlainHome } from '@/components/plain-site'
import { announcements, articles, settings } from '@/lib/public-content'
import { DeltropyHome } from '@/components/home/deltropy-home'

export default async function HomePage({searchParams}:{searchParams:Promise<{homeStyle?:string}>}) {
  const [posts, notices, site] = await Promise.all([articles(), announcements(), settings()])
  const {homeStyle}=await searchParams
  const style=homeStyle==='tiles'||homeStyle==='classic' ? homeStyle : site.homeStyle ?? (demo ? 'tiles' : 'classic')
  if(style==='tiles') return <TileHome posts={posts} notices={notices} preset={demo}
    covers={Object.fromEntries((site.products || []).filter(p=>p.listed).map(p=>[p.slug,p.scenes?.find(s=>s.image)?.image || '']))}/>
  return demo ? <DeltropyHome posts={posts} notices={notices} /> : <PlainHome posts={posts} notices={notices}/>
}
