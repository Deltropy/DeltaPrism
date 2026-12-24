import { useState } from 'react'
import { Check,Copy } from 'lucide-react'
import { useSite } from '../../theme-provider'
import { Input } from '../../ui/input'
import { Button } from '../../ui/button'
import { Card } from '../../ui/card'

export type Token={id:number;label:string;scope:'read'|'write';suffix:string;created:string;expires:string;used:string|null;state:'active'|'expired'|'revoked'}
export type Overview={enabled:boolean;remaining:number;tokens:Token[]}
export type Result={codes?:string[];qr?:string;secret?:string;token?:string}
export type Props={data:Overview;run:(cmd:object)=>Promise<Result|undefined>}
export const muted='text-xs leading-relaxed text-[var(--c-fg-muted)]'
export const menu='min-h-8 rounded-md border border-[var(--c-hairline)] px-3 text-xs'
export function useText(){
  const zh=useSite().locale.startsWith('zh')
  return (cn:string,en:string)=>zh?cn:en
}
export async function request<T>(query='',command?:object):Promise<T>{
  const response=await fetch('/api/console/security'+query,{cache:'no-store',...(command?{
    method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(command),
  }:{})})
  const result=await response.json()
  if(!response.ok)throw Error(result.error)
  return result
}
export function Credentials({factor}:{factor:boolean}){
  const t=useText()
  return <div className="flex flex-wrap gap-3">
    <label className="min-w-0 flex-auto space-y-1 text-xs">{t('当前密码','Current password')}
      <Input name="password" autoComplete="current-password" type="password" required/>
    </label>
    {factor && <label className="min-w-0 flex-auto space-y-1 text-xs">{t('新动态验证码或恢复码','Fresh authenticator or recovery code')}
      <Input name="code" autoComplete="one-time-code" maxLength={40} placeholder="000000" required/>
    </label>}
  </div>
}
export function SecretResult({value,close}:{value:string;close:()=>void}){
  const [copied,setCopied]=useState(false)
  const [failed,setFailed]=useState(false)
  const t=useText()
  return <Card className="space-y-4 p-5">
    <h3 className="text-sm font-semibold">{t('请立即保存，关闭后无法再次查看','Save now. This is shown only once.')}</h3>
    <pre className="select-all rounded-lg bg-[var(--c-muted)] p-4 font-mono text-sm leading-6 whitespace-pre-wrap break-all">{value}</pre>
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={async()=>{
        try{await navigator.clipboard.writeText(value);setCopied(true)}catch{setFailed(true)}
      }}>{copied?<Check size={14}/>:<Copy size={14}/>}{copied?t('已复制','Copied'):t('复制','Copy')}</Button>
      <Button onClick={close}>{t('已安全保存','Saved securely')}</Button>
      {failed && <p role="alert">{t('请手动复制','Copy the text manually')}</p>}
    </div>
  </Card>
}
