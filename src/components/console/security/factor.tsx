import { useState } from 'react'
import { ShieldCheck,Smartphone } from 'lucide-react'
import { Button } from '../../ui/button'
import { Card } from '../../ui/card'
import { Input } from '../../ui/input'
import { Credentials,muted,useText,type Props } from './shared'

export function Factor({data,run}:Props){
  const t=useText()
  const [mode,setMode]=useState<'begin'|'disable'|'rotate'|'enable'|'idle'>('idle')
  const [setup,setSetup]=useState<{qr:string;secret:string}>()
  const [password,setPassword]=useState('')
  function reset(){
    setMode('idle');setPassword('');setSetup(undefined)
  }
  const action={
    begin:t('生成二维码','Generate QR code'),disable:t('确认关闭双因素认证','Disable two-factor authentication'),
    rotate:t('替换全部恢复码','Replace recovery codes'),enable:t('验证并启用','Verify and enable'),idle:'',
  }
  return <Card className="space-y-5 p-5 sm:p-6">
    <div className="flex flex-wrap items-center gap-3">
      <div className="grid size-10 place-items-center rounded-xl bg-[var(--c-muted)]"><Smartphone size={20}/></div>
      <div className="flex-1">
        <h3 className="text-sm font-semibold">{t('验证器应用','Authenticator app')}</h3>
        <p className={muted}>{t('登录时使用密码和每 30 秒更新的六位验证码。','Sign in with a password and a six-digit code that changes every 30 seconds.')}</p>
      </div>
      <span className={'rounded-full bg-[var(--c-muted)] px-3 py-1 text-xs '+(data.enabled?'text-[var(--c-reused)]':'')}>
        {data.enabled?t('已启用','Enabled'):t('未启用','Not enabled')}
      </span>
    </div>
    {mode==='idle'?data.enabled?<div className="flex flex-wrap items-center gap-2 border-t border-[var(--line)] pt-4">
      <span className="mr-auto text-sm">{t('剩余恢复码','Recovery codes remaining')} · {data.remaining}</span>
      <Button variant="outline" onClick={()=>setMode('rotate')}>{t('重新生成','Regenerate')}</Button>
      <Button variant="destructive" onClick={()=>setMode('disable')}>{t('关闭双因素认证','Disable 2FA')}</Button>
    </div>:<Button onClick={()=>setMode('begin')}><ShieldCheck size={15}/>{t('设置双因素认证','Set up 2FA')}</Button>:
    <form key={mode} className="max-w-xl space-y-4" onSubmit={async e=>{
      e.preventDefault()
      const fields=new FormData(e.currentTarget)
      const pass=String(fields.get('password')||password)
      const result=await run({action:mode,password:pass,code:fields.get('code')||''})
      if(!result)return
      if(result.secret && result.qr){
        setPassword(pass);setSetup({secret:result.secret,qr:result.qr});setMode('enable')
      }else reset()
    }}>
      {mode==='enable' && setup?<div className="space-y-3">
        <p className={muted}>{t('在 10 分钟内扫码或手动输入密钥。启用后其他会话将退出。','Scan or enter the key within ten minutes. Other sessions will be signed out.')}</p>
        <img width={192} height={192} src={setup.qr} alt={t('验证器二维码','Authenticator QR code')} className="rounded-lg"/>
        <code className="block select-all text-sm break-all">{setup.secret}</code>
        <label className="block space-y-1 text-xs">{t('六位验证码','Six-digit code')}
          <Input name="code" autoComplete="one-time-code" required inputMode="numeric" pattern="[0-9]{6}" maxLength={6}/>
        </label>
      </div>:<>
        {mode==='rotate' && <p className={muted}>{t('旧恢复码会立即失效。','Existing recovery codes will stop working immediately.')}</p>}
        <Credentials factor={data.enabled}/>
      </>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant={mode==='disable'?'destructive':'default'}>{action[mode]}</Button>
        <Button variant="ghost" type="button" onClick={reset}>{t('取消','Cancel')}</Button>
      </div>
    </form>}
  </Card>
}
