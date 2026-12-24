import { useState } from 'react'
import type { VaultLink } from '@/lib/content/posts'

export function EditorBacklinks({id,lang,zh}:{id:number;lang:'zh'|'en';zh:boolean}){
  const [items,setItems]=useState<VaultLink[]>()
  const [error,setError]=useState(false)
  async function load(){
    setError(false)
    try{
      const response=await fetch('/api/console/posts/'+id+'/backlinks',{cache:'no-store'})
      if(!response.ok)throw Error()
      setItems((await response.json()).items)
    }catch{setError(true)}
  }
  return <details className="border-t border-[var(--line)] pt-3 text-sm"
    onToggle={e=>{if(e.currentTarget.open)void load()}}>
    <summary className="cursor-pointer font-medium">{zh?'反向链接':'Backlinks'} {items && ' · '+items.length}</summary>
    {error?<p role="alert">{zh?'读取失败，请重新展开':'Could not load. Reopen to retry.'}</p>
      :!items?<p>…</p>:items.length===0?<p className="mt-2 text-[var(--dim)]">
        {zh?'暂无已发布文章引用本文。':'No published articles link here yet.'}</p>
      :items.map(item=><a key={item.slug} className="mt-3 block rounded-lg bg-[var(--panel)] p-3 hover:underline"
        href={'/news/'+encodeURIComponent(item.slug)} target="_blank" rel="noopener noreferrer">
        {item.title[lang]} ↗
        <p className="mt-1 text-xs text-[var(--dim)]">{item.excerpt?.[lang]}</p>
      </a>)}
  </details>
}
