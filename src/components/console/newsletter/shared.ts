import type { catalog } from '@/lib/newsletter/catalog'
import type { History } from '@/lib/newsletter/delivery'
import { useSite } from '../../theme-provider'

export type Catalog=Awaited<ReturnType<typeof catalog>>
export type { History }
export type Run=(work:()=>Promise<void>)=>Promise<void>
export const menu='min-h-8 rounded-md border border-[var(--c-hairline)] px-3 text-xs'
export const muted='text-xs text-[var(--c-fg-muted)]'
export function useLabels(){
  const zh=useSite().locale.startsWith('zh')
  return {zh,t:(cn:string,en:string)=>zh?cn:en}
}
export async function request<T>(body?:object,id?:number):Promise<T>{
  const res=await fetch('/api/console/newsletter'+(id?'?id='+id:''),body?
    {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'})
  const result=await res.json()
  if(!res.ok)throw Error(result.error)
  return result
}
