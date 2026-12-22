'use client'

import React, { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Check, Globe, Lock, Moon, Sun, UserPlus } from 'lucide-react'
import { brand } from '@/config/brand'
import { SITE_CONFIG } from '@/config/site'
import { useSite } from '@/components/theme-provider'
import { Button } from '@/components/ui/button'
import { Input, Label } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { AsciiRefraction } from './ascii-refraction'

export function ConsoleLogin({
  registrationOpen,
  requireInvite,
  requireApproval,
}: {
  registrationOpen: boolean
  requireInvite: boolean
  requireApproval: boolean
}) {
  const router = useRouter()
  const { locale, setLocalePref, resolvedTheme, setThemePref } = useSite()
  const zh = locale.startsWith('zh')

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [loginBusy, setLoginBusy] = useState(false)
  const [loginError, setLoginError] = useState('')

  const [regName, setRegName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPassword, setRegPassword] = useState('')
  const [regInvite, setRegInvite] = useState('')
  const [regBusy, setRegBusy] = useState(false)
  const [regError, setRegError] = useState('')
  const [regDone, setRegDone] = useState<{ pending: boolean } | null>(null)

  async function onLogin(e: React.FormEvent) {
    e.preventDefault()
    setLoginBusy(true)
    setLoginError('')
    try {
      const res = await fetch('/api/admin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), password, remember }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => null)
        setLoginError(
          data?.errors?.[0]?.message ||
            data?.message ||
            (zh ? '邮箱或密码不正确，或账号尚未审批通过。' : 'Invalid credentials or account pending approval.'),
        )
        setLoginBusy(false)
        return
      }
      router.push('/console')
      router.refresh()
    } catch {
      setLoginError(zh ? '网络异常，请稍后重试。' : 'Network error. Please try again.')
      setLoginBusy(false)
    }
  }

  async function onRegister(e: React.FormEvent) {
    e.preventDefault()
    setRegBusy(true)
    setRegError('')
    try {
      const res = await fetch('/api/members/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: regName.trim(),
          email: regEmail.trim(),
          password: regPassword,
          inviteCode: regInvite.trim(),
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        const errMap: Record<string, [string, string]> = {
          registration_closed: ['当前未开放成员注册。', 'Registration is closed.'],
          invalid_name: ['请输入 2 到 60 个字符的姓名。', 'Name must be 2–60 characters.'],
          invalid_email: ['请输入有效邮箱地址。', 'Enter a valid email address.'],
          weak_password: ['密码需为 8 到 128 位。', 'Password must be 8–128 characters.'],
          invalid_invite: ['邀请码无效。', 'Invalid invite code.'],
          email_taken: ['该邮箱已注册。', 'This email is already registered.'],
        }
        const pair = errMap[String(data.error || '')]
        setRegError(pair ? (zh ? pair[0] : pair[1]) : zh ? '注册失败，请稍后重试。' : 'Registration failed.')
        setRegBusy(false)
        return
      }
      setRegDone({ pending: Boolean(data.pending) })
      setRegName('')
      setRegEmail('')
      setRegPassword('')
      setRegInvite('')
      setRegBusy(false)
    } catch {
      setRegError(zh ? '网络异常，请稍后重试。' : 'Network error.')
      setRegBusy(false)
    }
  }

  const highlights = zh
    ? ['双语分屏写作', '产品落地页沙箱', '55+ MCP 工具', 'Obsidian Vault']
    : ['Split Markdown', 'Landing Sandbox', '55+ MCP Tools', 'Obsidian Vault']

  const loginForm = (
    <form onSubmit={onLogin} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="console-email">{zh ? '邮箱' : 'Email'}</Label>
        <Input
          id="console-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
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
      <label className="flex cursor-pointer items-center gap-2 text-xs text-[var(--c-fg-muted)]">
        <input
          type="checkbox"
          checked={remember}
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

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[var(--c-canvas)] px-4 py-8">
      {/* Top minimal utility bar */}
      <div className="mb-5 flex w-full max-w-[440px] items-center justify-between lg:max-w-[920px]">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-[var(--c-fg-muted)] transition-colors hover:bg-[var(--c-muted)] hover:text-[var(--c-fg)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{zh ? '返回站点首页' : 'Back to site'}</span>
        </Link>
        <div className="flex items-center gap-1">
          <Button type="button" variant="ghost" size="sm" onClick={() => setLocalePref(zh ? 'en' : 'zh-CN')}>
            <Globe className="h-3.5 w-3.5" />
            <span>{zh ? 'EN' : '中文'}</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Toggle theme"
            onClick={() => setThemePref(resolvedTheme === 'dark' ? 'light' : 'dark')}
          >
            {resolvedTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Precision Two-Panel Optical Auth Frame */}
      <div className="relative mx-auto w-full max-w-[440px] lg:max-w-[920px]">
        {/* Soft ambient prism glow behind floating frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-6 -z-10 rounded-[36px] opacity-35 blur-3xl dark:opacity-25"
          style={{
            background:
              'radial-gradient(60% 55% at 28% 50%, rgba(99, 102, 241, 0.16), transparent 70%), radial-gradient(50% 55% at 52% 45%, rgba(14, 165, 233, 0.11), transparent 72%)',
          }}
        />

        <div className="relative overflow-hidden rounded-[22px] border border-[var(--c-hairline-strong)]/65 bg-[var(--c-card)] shadow-[0_1px_2px_rgba(15,23,42,0.04),0_20px_50px_-16px_rgba(15,23,42,0.12)] dark:border-white/[0.09] dark:shadow-[0_1px_2px_rgba(0,0,0,0.5),0_28px_64px_-18px_rgba(0,0,0,0.72)] lg:grid lg:min-h-[540px] lg:grid-cols-[1.06fr_1fr]">
          {/* Subtle top specular rim in dark mode */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 z-20 hidden h-px bg-gradient-to-r from-transparent via-white/18 to-transparent dark:block"
          />

          {/* Mobile compact prism strip */}
          <div className="relative h-[116px] overflow-hidden border-b border-[var(--c-hairline)] bg-gradient-to-b from-[#f5f7fb] to-[#eef2f7] dark:from-[#101218] dark:to-[#0b0d12] lg:hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 text-slate-900/[0.08] dark:text-white/[0.07]"
              style={{
                backgroundImage: 'radial-gradient(circle, currentColor 0.75px, transparent 0.75px)',
                backgroundSize: '18px 18px',
                maskImage: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 25%, transparent 100%)',
                WebkitMaskImage: 'radial-gradient(ellipse 80% 80% at 50% 50%, black 25%, transparent 100%)',
              }}
            />
            <AsciiRefraction className="relative z-10 h-full w-full" interactive={false} />
          </div>

          {/* Desktop Left Optical Prism Chamber */}
          <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-[var(--c-hairline)] bg-gradient-to-b from-[#f7f9fc] via-[#f2f5fa] to-[#edf1f7] dark:from-[#11131a] dark:via-[#0d0f15] dark:to-[#0a0c11] lg:flex">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 text-slate-900/[0.08] dark:text-white/[0.07]"
              style={{
                backgroundImage: 'radial-gradient(circle, currentColor 0.85px, transparent 0.85px)',
                backgroundSize: '20px 20px',
                maskImage: 'radial-gradient(ellipse 85% 78% at 50% 48%, black 35%, transparent 100%)',
                WebkitMaskImage: 'radial-gradient(ellipse 85% 78% at 50% 48%, black 35%, transparent 100%)',
              }}
            />

            <div className="relative z-10 flex items-center justify-between px-8 pt-7">
              <div className="inline-flex items-center gap-2 font-mono text-[10.5px] font-medium tracking-[0.14em] text-[var(--c-fg-muted)] uppercase">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-gradient-to-tr from-indigo-500 via-cyan-400 to-emerald-400"
                />
                <span>{SITE_CONFIG.platform.toUpperCase()} · CONSOLE</span>
              </div>
              <span className="font-mono text-[10px] text-[var(--c-fg-muted)]/70">Δ · λ</span>
            </div>

            <div className="relative z-10 flex flex-1 items-center justify-center px-2 py-2">
              <AsciiRefraction className="h-[272px] w-full" />
            </div>

            <div className="relative z-10 space-y-3.5 px-8 pb-8 pt-1">
              <div
                aria-hidden="true"
                className="h-[2px] w-11 rounded-full opacity-80"
                style={{
                  background: 'linear-gradient(90deg, #e11d48, #f59e0b, #10b981, #06b6d4, #6366f1, #8b5cf6)',
                }}
              />
              <p className="max-w-[34ch] text-[14.5px] font-medium leading-relaxed tracking-[-0.01em] text-[var(--c-fg)]">
                {zh
                  ? '集双语编辑、产品落地页编排、受众触达与 AI Agent 集于一体的现代内容工作台。'
                  : 'Unified editorial publishing, product landings, audience outreach, and AI-native MCP ops.'}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {highlights.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center rounded-full border border-[var(--c-hairline)] bg-[var(--c-card)]/75 px-2.5 py-1 text-[11px] font-medium text-[var(--c-fg-secondary)] shadow-2xs backdrop-blur-xs dark:bg-white/[0.04] dark:shadow-none"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </aside>

          {/* Right Panel: Crisp Distraction-Free Auth Surface */}
          <section className="relative flex flex-col justify-center bg-[var(--c-card)] px-6 py-7 sm:px-9 sm:py-9 lg:px-10 lg:py-10">
            <div className="mx-auto w-full max-w-[368px]">
              <div className="mb-6 flex items-center gap-2.5">
                <img
                  src={resolvedTheme === 'dark' ? brand.darkLogo : brand.logo}
                  alt=""
                  width={30}
                  height={30}
                  className="shrink-0"
                />
                <div>
                  <h1 className="text-[17px] font-semibold tracking-tight text-[var(--c-fg)]">
                    {SITE_CONFIG.platform} Console
                  </h1>
                  <p className="text-xs text-[var(--c-fg-muted)]">
                    {zh ? '登录管理员或编辑账号继续' : 'Sign in with your staff account'}
                  </p>
                </div>
              </div>

              {registrationOpen ? (
                <Tabs defaultValue="login">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="login">{zh ? '账号登录' : 'Sign in'}</TabsTrigger>
                    <TabsTrigger value="register">{zh ? '成员注册' : 'Member sign-up'}</TabsTrigger>
                  </TabsList>
                  <TabsContent value="login">{loginForm}</TabsContent>
                  <TabsContent value="register">
                    {regDone ? (
                      <div className="space-y-2 rounded-lg border border-[var(--c-reused)]/25 bg-[var(--c-reused)]/10 p-3.5 text-xs text-[var(--c-reused)]">
                        <div className="flex items-center gap-2 font-medium">
                          <Check className="h-4 w-4 shrink-0" />
                          <span>
                            {regDone.pending
                              ? zh
                                ? '注册申请已提交，请等待管理员审批。'
                                : 'Submitted. Pending admin approval.'
                              : zh
                                ? '注册成功，账号与成员资料已创建。'
                                : 'Registration succeeded.'}
                          </span>
                        </div>
                      </div>
                    ) : (
                      <form onSubmit={onRegister} className="space-y-3">
                        {requireApproval && (
                          <p className="rounded-md border border-[var(--c-hairline)] bg-[var(--c-sidebar)] px-3 py-2 text-[11.5px] text-[var(--c-fg-muted)]">
                            {zh ? '已开启审批：提交后需管理员审核通过才能生效。' : 'Approval required before your account becomes active.'}
                          </p>
                        )}
                        <div className="space-y-1">
                          <Label htmlFor="reg-name">{zh ? '姓名或署名' : 'Name'}</Label>
                          <Input id="reg-name" required minLength={2} maxLength={60} value={regName} onChange={(e) => setRegName(e.target.value)} />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="reg-email">{zh ? '邮箱' : 'Email'}</Label>
                          <Input id="reg-email" type="email" required value={regEmail} onChange={(e) => setRegEmail(e.target.value)} />
                        </div>
                        <div className="space-y-1">
                          <Label htmlFor="reg-pass">{zh ? '密码（至少 8 位）' : 'Password (min 8 chars)'}</Label>
                          <Input id="reg-pass" type="password" required minLength={8} maxLength={128} value={regPassword} onChange={(e) => setRegPassword(e.target.value)} />
                        </div>
                        {requireInvite && (
                          <div className="space-y-1">
                            <Label htmlFor="reg-invite">{zh ? '邀请码' : 'Invite code'}</Label>
                            <Input id="reg-invite" required value={regInvite} onChange={(e) => setRegInvite(e.target.value)} />
                          </div>
                        )}
                        {regError && (
                          <p
                            role="alert"
                            className="rounded-md border border-[var(--c-danger)]/25 bg-[var(--c-danger)]/10 px-3 py-2 text-xs text-[var(--c-danger)]"
                          >
                            {regError}
                          </p>
                        )}
                        <Button type="submit" variant="primary" disabled={regBusy} className="w-full" size="lg">
                          <UserPlus className="h-3.5 w-3.5" />
                          <span>{regBusy ? (zh ? '提交中...' : 'Submitting...') : zh ? '提交注册' : 'Create account'}</span>
                        </Button>
                      </form>
                    )}
                  </TabsContent>
                </Tabs>
              ) : (
                loginForm
              )}

              <div className="mt-6 border-t border-[var(--c-hairline)] pt-4 text-center text-xs text-[var(--c-fg-muted)]">
                <Link href="/admin" className="transition-colors hover:text-[var(--c-fg)] hover:underline">
                  {zh ? '切换到底层 Payload CMS 控制台 →' : 'Open raw Payload CMS admin →'}
                </Link>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
