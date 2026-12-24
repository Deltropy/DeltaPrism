'use client'
import { AppearancePanel } from './appearance-panel'
import { OptionSelect, Option } from './controls'

import React, { useCallback, useEffect, useState } from 'react'
import {
  ArrowUpRight,
  Globe,
  Mail,
  MessageSquare,
  Save,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { useSite } from '@/components/theme-provider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Label, Textarea } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

type SiteConfig = Record<string, unknown>

type MailConfig = {
  enabled: boolean
  host: string
  port: number
  secure: boolean
  username: string
  password?: string
  sender: string
  senderName: string
  notify: boolean
  hasCredential: boolean
}

export function SettingsManager() {
  const { locale } = useSite()
  const zh = locale.startsWith('zh')
  const [isAdmin, setIsAdmin] = useState(false)
  const [preset,setPreset]=useState(false)
  const [site, setSite] = useState<SiteConfig>({})
  const [mail, setMail] = useState<MailConfig | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Test email state
  const [testEmail, setTestEmail] = useState('')
  const [testingMail, setTestingMail] = useState(false)
  const [testResult, setTestResult] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/console/settings', { cache: 'no-store' })
      if (!res.ok) throw new Error(zh ? '加载站点配置失败' : 'Failed to load settings')
      const data = (await res.json()) as {
        preset?: boolean
        isAdmin?: boolean
        site?: SiteConfig
        mail?: MailConfig | null
      }
      setIsAdmin(Boolean(data.isAdmin))
      setPreset(Boolean(data.preset))
      setSite(data.site || {})
      setMail(data.mail ? { ...data.mail, password: '' } : null)
    } catch (err) {
      setError(err instanceof Error ? err.message : zh ? '加载失败' : 'Load failed')
    } finally {
      setLoading(false)
    }
  }, [zh])

  useEffect(() => {
    void load()
  }, [load])

  function setSiteField(key: string, value: unknown) {
    setSite((prev) => ({ ...prev, [key]: value }))
  }

  function setMailField<K extends keyof MailConfig>(key: K, value: MailConfig[K]) {
    setMail((prev) => (prev ? { ...prev, [key]: value } : prev))
  }

  const str = (key: string) => (typeof site[key] === 'string' ? (site[key] as string) : '')
  const bool = (key: string, fallback = false) => (typeof site[key] === 'boolean' ? (site[key] as boolean) : fallback)

  async function saveAll(scope: 'site' | 'mail') {
    setSaving(true)
    setError(null)
    setNotice(null)
    try {
      const payload =
        scope === 'site'
          ? { site }
          : {
              mail: mail
                ? {
                    enabled: mail.enabled,
                    host: mail.host,
                    port: Number(mail.port) || 587,
                    secure: mail.secure,
                    username: mail.username,
                    password: mail.password || undefined,
                    sender: mail.sender,
                    senderName: mail.senderName,
                    notify: mail.notify,
                  }
                : undefined,
            }
      const res = await fetch('/api/console/settings', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const data = (await res.json().catch(() => null)) as { error?: string } | null
      if (!res.ok) throw new Error(data?.error || (zh ? '保存失败' : 'Save failed'))
      setNotice(
        scope === 'site'
          ? zh
            ? '站点设置已保存并立即生效。'
            : 'Site settings saved.'
          : zh
            ? '邮件 SMTP 设置已保存。'
            : 'Mail & SMTP settings saved.',
      )
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : zh ? '保存失败' : 'Save failed')
    } finally {
      setSaving(false)
    }
  }

  async function sendTestEmail(e: React.FormEvent) {
    e.preventDefault()
    if (!testEmail.trim()) return
    setTestingMail(true)
    setError(null)
    setTestResult(null)
    try {
      const res = await fetch('/api/mail-test', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-mail-test': '1' },
        body: JSON.stringify({ email: testEmail.trim() }),
      })
      const data = (await res.json().catch(() => null)) as { error?: string } | null
      if (!res.ok) throw new Error(data?.error || (zh ? '测试邮件发送失败' : 'Test email failed'))
      setTestResult(zh ? `测试邮件已投递至 ${testEmail.trim()}` : `Test email sent to ${testEmail.trim()}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : zh ? '测试发送失败' : 'Test failed')
    } finally {
      setTestingMail(false)
    }
  }

  if (loading) {
    return <div className="py-12 text-center text-sm text-[var(--dim)]">{zh ? '加载配置中...' : 'Loading settings...'}</div>
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-[var(--c-fg)]">
            {zh ? '站点与邮件设置' : 'Site & Mail Settings'}
          </h2>
          <p className="mt-0.5 text-xs text-[var(--c-fg-muted)]">
            {zh
              ? '管理品牌视觉、首页模块开关、评论与 SEO 分析、成员注册策略以及 SMTP 邮件发信。'
              : 'Configure brand identity, homepage sections, comments & SEO, member registration rules, and SMTP delivery.'}
          </p>
        </div>
        <Button variant="outline" size="sm" asChild>
          <a href="/console/fields/globals/site-settings">
            <span>{zh ? '站点与自定义区块' : 'Site & custom sections'}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </Button>
      </div>

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}

      <Tabs defaultValue="brand">
        <TabsList>
          <TabsTrigger value="brand">
            <Sparkles className="h-3.5 w-3.5" />
            <span>{zh ? '品牌与首页' : 'Brand & Home'}</span>
          </TabsTrigger>
          <TabsTrigger value="comments">
            <MessageSquare className="h-3.5 w-3.5" />
            <span>{zh ? '评论与 SEO' : 'Comments & SEO'}</span>
          </TabsTrigger>
          <TabsTrigger value="registration">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{zh ? '成员注册策略' : 'Registration'}</span>
          </TabsTrigger>
          {isAdmin && mail && (
            <TabsTrigger value="mail">
              <Mail className="h-3.5 w-3.5" />
              <span>{zh ? '邮件与 SMTP' : 'Email & SMTP'}</span>
            </TabsTrigger>
          )}
        </TabsList>

        {/* BRAND & HOME TAB */}
        <TabsContent value="brand" className="space-y-5">
          <AppearancePanel {...{zh,preset,site,saving}} change={setSiteField} save={()=>void saveAll('site')}/>
          <Card>
            <CardHeader>
              <CardTitle>{zh ? '品牌与主题色' : 'Brand Identity'}</CardTitle>
              <CardDescription>
                {zh ? '用于导航栏、OpenGraph 元信息、RSS 订阅源与默认强调色。' : 'Used in navigation, OpenGraph metadata, feeds, and accent tokens.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label>{zh ? '组织名称' : 'Organization'}</Label>
                <Input value={str('organization')} onChange={(e) => setSiteField('organization', e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{zh ? '站点公开地址 (Public URL)' : 'Public URL'}</Label>
                <Input
                  disabled={!isAdmin}
                  value={str('publicUrl')}
                  onChange={(e) => setSiteField('publicUrl', e.target.value)}
                  placeholder="https://example.org"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{zh ? '站点标题 (EN)' : 'Site Title (EN)'}</Label>
                <Input value={str('title')} onChange={(e) => setSiteField('title', e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>{zh ? '站点标题 (中文)' : 'Site Title (ZH)'}</Label>
                <Input value={str('titleZh')} onChange={(e) => setSiteField('titleZh', e.target.value)} />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label>{zh ? '站点描述' : 'Site Description'}</Label>
                <Textarea
                  rows={2}
                  value={str('description')}
                  onChange={(e) => setSiteField('description', e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{zh ? '浅色主题强调色' : 'Light Mode Accent'}</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={str('lightAccent') || '#224c8c'}
                    onChange={(e) => setSiteField('lightAccent', e.target.value)}
                    className="h-9 w-11 cursor-pointer rounded-lg border border-[var(--line)] bg-transparent p-1"
                  />
                  <Input value={str('lightAccent')} onChange={(e) => setSiteField('lightAccent', e.target.value)} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>{zh ? '深色主题强调色' : 'Dark Mode Accent'}</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={str('darkAccent') || '#9abfff'}
                    onChange={(e) => setSiteField('darkAccent', e.target.value)}
                    className="h-9 w-11 cursor-pointer rounded-lg border border-[var(--line)] bg-transparent p-1"
                  />
                  <Input value={str('darkAccent')} onChange={(e) => setSiteField('darkAccent', e.target.value)} />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{zh ? '首页文案与区块开关' : 'Homepage Copy & Modules'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>{zh ? '首页风格' : 'Homepage Style'}</Label>
                  <OptionSelect
                    value={str('homeStyle') === 'tiles' ? 'tiles' : 'classic'}
                    onValueChange={(value) => setSiteField('homeStyle', value)}
                    className="h-8 w-full rounded-md border border-[var(--c-hairline)] bg-[var(--c-canvas)] px-2.5 text-[13px] text-[var(--c-fg)]"
                  >
                    <Option value="classic">{zh ? '深海门扉 / 经典风格 (classic)' : 'Ocean Doorway / Classic'}</Option>
                    <Option value="tiles">{zh ? '简约平铺风 (tiles)' : 'Minimal Tiles'}</Option>
                  </OptionSelect>
                </div>
                <div className="space-y-1.5">
                  <Label>{zh ? '首页显示文章数' : 'Homepage Post Count'}</Label>
                  <Input
                    type="number"
                    min={1}
                    max={20}
                    value={typeof site.postCount === 'number' ? site.postCount : 6}
                    onChange={(e) => setSiteField('postCount', Number(e.target.value) || 6)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{zh ? '主标题 (中文)' : 'Headline (ZH)'}</Label>
                  <Input value={str('headlineZh')} onChange={(e) => setSiteField('headlineZh', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>{zh ? '主标题 (EN)' : 'Headline (EN)'}</Label>
                  <Input value={str('headline')} onChange={(e) => setSiteField('headline', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>{zh ? '副标题 (中文)' : 'Tagline (ZH)'}</Label>
                  <Input value={str('taglineZh')} onChange={(e) => setSiteField('taglineZh', e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>{zh ? '副标题 (EN)' : 'Tagline (EN)'}</Label>
                  <Input value={str('tagline')} onChange={(e) => setSiteField('tagline', e.target.value)} />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  ['showNews', zh ? '显示新闻动态区块' : 'Show News Section'],
                  ['showProducts', zh ? '显示产品展示区块' : 'Show Products Section'],
                  ['showResearch', zh ? '显示研究实验区块' : 'Show Research Section'],
                  ['showSubscribe', zh ? '显示邮件订阅卡片' : 'Show Subscribe Band'],
                  ['showFooterNav', zh ? '显示页脚导航链接' : 'Show Footer Navigation'],
                  ['hideAdminEntry', zh ? '隐藏页脚后台入口' : 'Hide Footer Admin Link'],
                ].map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--panel)]/45 px-3.5 py-2.5 text-xs font-medium text-[var(--ink)]"
                  >
                    <span>{label}</span>
                    <Switch checked={bool(key, key !== 'hideAdminEntry')} onCheckedChange={(v) => setSiteField(key, v)} />
                  </label>
                ))}
              </div>

              <div className="flex justify-end">
                <Button variant="primary" size="sm" disabled={saving} onClick={() => void saveAll('site')}>
                  <Save className="h-3.5 w-3.5" />
                  <span>{saving ? (zh ? '保存中...' : 'Saving...') : zh ? '保存品牌与首页设置' : 'Save Brand Settings'}</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* COMMENTS & SEO TAB */}
        <TabsContent value="comments" className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>{zh ? '文章评论系统' : 'Article Comments'}</CardTitle>
              <CardDescription>
                {zh ? '支持 Giscus（GitHub Discussions）、Waline 或 Twikoo，随站点明暗主题自动切换。' : 'Supports Giscus, Waline, or Twikoo with automatic light/dark theme sync.'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="max-w-xs space-y-1.5">
                <Label>{zh ? '评论引擎' : 'Comments Provider'}</Label>
                <OptionSelect
                  value={str('commentsProvider') || 'none'}
                  onValueChange={(value) => setSiteField('commentsProvider', value)}
                  className="h-9 w-full rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                >
                  <Option value="none">{zh ? '关闭评论 (none)' : 'Disabled'}</Option>
                  <Option value="giscus">Giscus (GitHub Discussions)</Option>
                  <Option value="waline">Waline</Option>
                  <Option value="twikoo">Twikoo</Option>
                </OptionSelect>
              </div>

              {str('commentsProvider') === 'giscus' && (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Giscus Repo (owner/repo)</Label>
                    <Input value={str('giscusRepo')} onChange={(e) => setSiteField('giscusRepo', e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>Giscus Repo ID</Label>
                    <Input value={str('giscusRepoId')} onChange={(e) => setSiteField('giscusRepoId', e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>Giscus Category</Label>
                    <Input value={str('giscusCategory')} onChange={(e) => setSiteField('giscusCategory', e.target.value)} />
                  </div>
                  <div className="space-y-1">
                    <Label>Giscus Category ID</Label>
                    <Input value={str('giscusCategoryId')} onChange={(e) => setSiteField('giscusCategoryId', e.target.value)} />
                  </div>
                </div>
              )}
              {str('commentsProvider') === 'waline' && (
                <div className="max-w-md space-y-1">
                  <Label>Waline Server URL</Label>
                  <Input
                    value={str('walineServerUrl')}
                    onChange={(e) => setSiteField('walineServerUrl', e.target.value)}
                    placeholder="https://waline.example.com"
                  />
                </div>
              )}
              {str('commentsProvider') === 'twikoo' && (
                <div className="max-w-md space-y-1">
                  <Label>Twikoo Env ID</Label>
                  <Input
                    value={str('twikooEnvId')}
                    onChange={(e) => setSiteField('twikooEnvId', e.target.value)}
                    placeholder="https://twikoo.example.com"
                  />
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-[var(--accent)]" />
                <span>{zh ? '阅读统计、搜索引擎验证与无 Cookie 分析' : 'Views, Search Verification & Privacy Analytics'}</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--panel)]/45 px-4 py-3 text-sm">
                <div>
                  <div className="font-medium text-[var(--ink)]">{zh ? '启用无 Cookie 阅读计数' : 'Enable Cookie-Free View Counter'}</div>
                  <div className="text-xs text-[var(--dim)]">
                    {zh ? '按文章/实验报告记录独立访问量，不植入追踪 Cookie。' : 'Count unique reads per post/study without tracking cookies.'}
                  </div>
                </div>
                <Switch checked={bool('enableViewCounts', true)} onCheckedChange={(v) => setSiteField('enableViewCounts', v)} />
              </label>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Google Site Verification</Label>
                  <Input
                    value={str('googleVerification')}
                    onChange={(e) => setSiteField('googleVerification', e.target.value)}
                    placeholder="google-site-verification token"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Bing Site Verification</Label>
                  <Input
                    value={str('bingVerification')}
                    onChange={(e) => setSiteField('bingVerification', e.target.value)}
                    placeholder="msvalidate.01 token"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{zh ? '隐私统计服务' : 'Analytics Provider'}</Label>
                  <OptionSelect
                    value={str('analyticsProvider') || 'none'}
                    onValueChange={(value) => setSiteField('analyticsProvider', value)}
                    className="h-8 w-full rounded-md border border-[var(--c-hairline)] bg-[var(--c-canvas)] px-2.5 text-[13px] text-[var(--c-fg)]"
                  >
                    <Option value="none">{zh ? '关闭' : 'None'}</Option>
                    <Option value="umami">Umami</Option>
                    <Option value="plausible">Plausible</Option>
                  </OptionSelect>
                </div>
                <div className="space-y-1.5">
                  <Label>{zh ? '脚本地址 (Script URL)' : 'Analytics Script URL'}</Label>
                  <Input
                    value={str('analyticsScriptUrl')}
                    onChange={(e) => setSiteField('analyticsScriptUrl', e.target.value)}
                    placeholder="https://analytics.example.com/script.js"
                  />
                </div>
                <div className="space-y-1.5 md:col-span-2">
                  <Label>{zh ? 'Website ID / Domain' : 'Website ID / Domain'}</Label>
                  <Input
                    value={str('analyticsWebsiteId')}
                    onChange={(e) => setSiteField('analyticsWebsiteId', e.target.value)}
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <Button variant="primary" size="sm" disabled={saving} onClick={() => void saveAll('site')}>
                  <Save className="h-3.5 w-3.5" />
                  <span>{saving ? (zh ? '保存中...' : 'Saving...') : zh ? '保存评论与 SEO 设置' : 'Save Comments & SEO'}</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* REGISTRATION TAB */}
        <TabsContent value="registration" className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>{zh ? '成员自助注册规则' : 'Member Self-Registration'}</CardTitle>
              <CardDescription>
                {zh
                  ? '开启后，注册入口将显示在 /console/login 登录页（公开成员名录页仅展示名录）。'
                  : 'When enabled, the registration tab appears on /console/login (public /organization/members stays directory-only).'}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <label className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--panel)]/45 px-4 py-3 text-sm">
                <div>
                  <div className="font-medium text-[var(--ink)]">{zh ? '允许成员自助注册' : 'Allow Member Sign-Up'}</div>
                  <div className="text-xs text-[var(--dim)]">
                    {zh ? '在登录页显示“成员注册”标签页。' : 'Show the member registration tab on login pages.'}
                  </div>
                </div>
                <Switch
                  checked={bool('allowMemberRegistration', false)}
                  onCheckedChange={(v) => setSiteField('allowMemberRegistration', v)}
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--panel)]/45 px-4 py-3 text-sm">
                <div>
                  <div className="font-medium text-[var(--ink)]">{zh ? '新账号需要管理员审批' : 'Require Admin Approval'}</div>
                  <div className="text-xs text-[var(--dim)]">
                    {zh ? '开启后新注册账号默认为待审批，可在“受众与团队 → 账号与审批”中一键通过。' : 'New registrations remain pending until approved under Audience & Team.'}
                  </div>
                </div>
                <Switch
                  checked={bool('requireRegistrationApproval', true)}
                  onCheckedChange={(v) => setSiteField('requireRegistrationApproval', v)}
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--panel)]/45 px-4 py-3 text-sm">
                <div>
                  <div className="font-medium text-[var(--ink)]">{zh ? '必须填写邀请码' : 'Require Invite Code'}</div>
                  <div className="text-xs text-[var(--dim)]">
                    {zh ? '防止陌生人随意提交注册申请。' : 'Prevent unsolicited sign-up submissions.'}
                  </div>
                </div>
                <Switch
                  checked={bool('requireRegistrationInvite', false)}
                  onCheckedChange={(v) => setSiteField('requireRegistrationInvite', v)}
                />
              </label>

              {bool('requireRegistrationInvite', false) && (
                <div className="max-w-sm space-y-1.5">
                  <Label>{zh ? '注册邀请码' : 'Invite Code'}</Label>
                  <Input
                    value={str('registrationInviteCode')}
                    onChange={(e) => setSiteField('registrationInviteCode', e.target.value)}
                    placeholder="DELTROPY-2026"
                  />
                </div>
              )}

              <div className="flex justify-end">
                <Button variant="primary" size="sm" disabled={saving} onClick={() => void saveAll('site')}>
                  <Save className="h-3.5 w-3.5" />
                  <span>{saving ? (zh ? '保存中...' : 'Saving...') : zh ? '保存注册策略' : 'Save Registration Rules'}</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* MAIL & SMTP TAB */}
        {isAdmin && mail && (
          <TabsContent value="mail" className="space-y-5">
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle>{zh ? 'SMTP 邮件服务配置' : 'SMTP Mail Delivery'}</CardTitle>
                    <CardDescription>
                      {zh
                        ? '用于文章发布订阅推送、账号注册审批通知与站内手动群发邮件。密钥采用只写加密存储。'
                        : 'Powers newsletter digests, approval notifications, and manual batch mail. Passwords are write-only.'}
                    </CardDescription>
                  </div>
                  {mail.hasCredential && (
                    <Badge variant="success">{zh ? '已保存 SMTP 密钥' : 'Credential Saved'}</Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--panel)]/45 px-4 py-2.5 text-xs font-medium text-[var(--ink)]">
                    <span>{zh ? '启用邮件发送服务' : 'Enable SMTP Delivery'}</span>
                    <Switch checked={mail.enabled} onCheckedChange={(v) => setMailField('enabled', v)} />
                  </label>
                  <label className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--panel)]/45 px-4 py-2.5 text-xs font-medium text-[var(--ink)]">
                    <span>{zh ? '使用 TLS / SSL 安全连接' : 'Use SSL / TLS (port 465)'}</span>
                    <Switch checked={mail.secure} onCheckedChange={(v) => setMailField('secure', v)} />
                  </label>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>{zh ? 'SMTP 主机' : 'SMTP Host'}</Label>
                    <Input
                      value={mail.host}
                      onChange={(e) => setMailField('host', e.target.value)}
                      placeholder="smtp.resend.com"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{zh ? '端口' : 'Port'}</Label>
                    <Input
                      type="number"
                      value={mail.port}
                      onChange={(e) => setMailField('port', Number(e.target.value) || 587)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{zh ? '用户名' : 'Username'}</Label>
                    <Input
                      value={mail.username}
                      onChange={(e) => setMailField('username', e.target.value)}
                      placeholder="resend"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{zh ? '密码 / API Key（留空保持不变）' : 'Password / API Key (leave blank to keep)'}</Label>
                    <Input
                      type="password"
                      value={mail.password || ''}
                      onChange={(e) => setMailField('password', e.target.value)}
                      placeholder={mail.hasCredential ? '••••••••••••' : ''}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{zh ? '发件人邮箱' : 'From Address'}</Label>
                    <Input
                      value={mail.sender}
                      onChange={(e) => setMailField('sender', e.target.value)}
                      placeholder="news@deltropy.org"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>{zh ? '发件人显示名称' : 'Sender Display Name'}</Label>
                    <Input
                      value={mail.senderName}
                      onChange={(e) => setMailField('senderName', e.target.value)}
                      placeholder="Deltropy"
                    />
                  </div>
                </div>

                <label className="flex items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--panel)]/45 px-4 py-2.5 text-xs font-medium text-[var(--ink)]">
                  <span>{zh ? '新文章发布时默认允许通知订阅者' : 'Allow subscriber digest notifications on publish'}</span>
                  <Switch checked={mail.notify} onCheckedChange={(v) => setMailField('notify', v)} />
                </label>

                <div className="flex justify-end">
                  <Button variant="primary" size="sm" disabled={saving} onClick={() => void saveAll('mail')}>
                    <Save className="h-3.5 w-3.5" />
                    <span>{saving ? (zh ? '保存中...' : 'Saving...') : zh ? '保存 SMTP 配置' : 'Save SMTP Settings'}</span>
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{zh ? '发送测试邮件' : 'Send Test Email'}</CardTitle>
                <CardDescription>
                  {zh ? '先保存上方 SMTP 配置，再向指定邮箱发送一封诊断测试信。' : 'Save your SMTP settings above, then send a live verification email.'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={(e) => void sendTestEmail(e)} className="flex flex-wrap items-center gap-2">
                  <Input
                    type="email"
                    required
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="max-w-sm"
                  />
                  <Button type="submit" variant="outline" size="default" disabled={testingMail}>
                    <Send className="h-3.5 w-3.5" />
                    <span>{testingMail ? (zh ? '发送中...' : 'Sending...') : zh ? '发送测试信' : 'Send Test'}</span>
                  </Button>
                </form>
                {testResult && (
                  <p className="mt-3 text-xs text-emerald-600 dark:text-emerald-400">{testResult}</p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  )
}
