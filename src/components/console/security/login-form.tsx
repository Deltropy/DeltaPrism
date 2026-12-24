'use client'
import React,{useState} from 'react'
import { Lock } from 'lucide-react'
import { Input,Label } from '../../ui/input'
import { Button } from '../../ui/button'

export function LoginForm({zh}:{zh:boolean}){
  const [code,setCode]=useState('')
  const [challenge,setChallenge]=useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [loginBusy, setLoginBusy] = useState(false)
  const [loginError, setLoginError] = useState('')

  async function onLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoginBusy(true)
    setLoginError('')
    try {
      const res = await fetch('/api/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password, remember, code }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        if(data.factor){
          setChallenge(true)
          setCode('')
          setLoginError(data.message==='factor_required'?'':res.status===429?
            (zh?'尝试过多，请在 5 分钟后重试。':'Too many attempts. Try again in five minutes.'):
            (zh?'验证码无效或已使用，请使用新验证码。':'Invalid or already used. Enter a fresh code.'))
          setLoginBusy(false)
          return
        }
        setLoginError(
          data?.errors?.[0]?.message ||
            data?.message ||
            (zh ? '邮箱或密码不正确，或账号尚未审批通过。' : 'Invalid credentials or account pending approval.'),
        )
        setLoginBusy(false)
        return
      }
      window.location.assign('/console')
    } catch {
      setLoginError(zh ? '网络异常，请稍后重试。' : 'Network error. Please try again.')
      setLoginBusy(false)
    }
  }

  return (
    <form onSubmit={onLogin} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="console-email">{zh ? '邮箱' : 'Email'}</Label>
        <Input
          id="console-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={e=>{setEmail(e.target.value);setChallenge(false);setCode('')}}
          placeholder="admin@example.com"
          className="h-9"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="console-password">{zh ? '密码' : 'Password'}</Label>
        <Input
          id="console-password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="h-9"
        />
      </div>
      {challenge && <div className="space-y-1.5">
        <Label htmlFor="login-factor">{zh?'动态验证码或恢复码':'Authenticator or recovery code'}</Label>
        <Input autoFocus required autoComplete="one-time-code" id="login-factor" value={code}
          maxLength={40} onChange={e=>setCode(e.target.value)} placeholder="000000" className="h-9 font-mono"/>
      </div>}
      <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--c-fg-muted)]">
        <input
          type="checkbox"
          name="remember" checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
          className="size-3.5 rounded accent-[var(--c-accent)]"
        />
        <span>{zh ? '保持登录状态（30 天）' : 'Keep me signed in (30 days)'}</span>
      </label>
      {loginError && (
        <p
          role="alert"
          className="rounded-md border border-[var(--c-danger)]/25 bg-[var(--c-danger)]/10 px-3 py-2 text-xs text-[var(--c-danger)]"
        >
          {loginError}
        </p>
      )}
      <Button type="submit" variant="primary" disabled={loginBusy} className="w-full" size="lg">
        <Lock className="h-3.5 w-3.5" />
        <span>{loginBusy ? (zh ? '登录中...' : 'Signing in...') : zh ? '进入工作台' : 'Sign in to Console'}</span>
      </Button>
    </form>
  )
}
