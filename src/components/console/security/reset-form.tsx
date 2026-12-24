'use client'
import { useState } from 'react'
import { Input } from '../../ui/input'
import { Button } from '../../ui/button'
import { Card } from '../../ui/card'
import { muted,useText } from './shared'

export function ResetForm({token}:{token:string}){
  const t=useText()
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  return <main className="grid min-h-screen place-items-center p-4">
    <Card className="w-full max-w-md space-y-4 p-6">
      <h1 className="text-xl font-semibold">{t('重置密码','Reset password')}</h1>
      <form className="space-y-4" onSubmit={async e=>{
        e.preventDefault()
        const fields=new FormData(e.currentTarget)
        const password=fields.get('password')
        if(password!==fields.get('confirm'))return setError(t('两次密码不一致。','Passwords do not match.'))
        const code=String(fields.get('code')||'').trim()
        setBusy(true);setError('')
        try{
          const res=await fetch('/api/users/reset-password',{
            method:'POST',headers:{'Content-Type':'application/json',...(code?{'x-totp-code':code}:{})},
            body:JSON.stringify({password,token}),referrerPolicy:'no-referrer',
          })
          if(res.ok){window.location.replace('/console');return}
          setError(t('请检查重置链接和验证码。多次失败请等待五分钟再试。','Check your reset link and code. After repeated failures, wait five minutes.'))
        }catch{setError(t('网络错误，请重试。','Network error. Please retry.'))}
        finally{setBusy(false)}
      }}>
        <label className="block space-y-1 text-sm">{t('新密码','New password')}
          <Input name="password" type="password" required autoComplete="new-password"/>
        </label>
        <label className="block space-y-1 text-sm">{t('确认新密码','Confirm new password')}
          <Input name="confirm" type="password" required autoComplete="new-password"/>
        </label>
        <label className="block space-y-1 text-sm">{t('动态验证码或恢复码','Authenticator or recovery code')}
          <Input name="code" autoComplete="one-time-code" maxLength={40}/>
        </label>
        <p className={muted}>{t('已启用双因素认证的账户必须填写。','Required for accounts with two-factor authentication.')}</p>
        {error && <p role="alert" className="text-sm text-[var(--c-danger)]">{error}</p>}
        <Button type="submit" disabled={busy}>{t('重置密码','Reset password')}</Button>
      </form>
      <a href="/console/login" className={muted}>{t('返回登录','Back to sign in')}</a>
    </Card>
  </main>
}
