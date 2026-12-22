'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import {
  ArrowUpRight,
  Check,
  Copy,
  CornerUpRight,
  Cpu,
  Database,
  Download,
  FolderSync,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Upload,
  Webhook as WebhookIcon,
} from 'lucide-react'
import { MCP_TOOLS, type ToolGroup } from '@/components/admin/mcp-catalog'
import { useSite } from '@/components/theme-provider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input, Label } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

type WebhookRow = {
  id: number
  name: string
  channel: string
  url: string
  events: string[]
  active: boolean
  createdAt: string
}

type RedirectRow = {
  id: number
  from: string
  to: string
  code: string
  active: boolean
}

type VaultJobRow = {
  id: number
  name?: string
  repo?: string
  branch?: string
  active?: boolean
  autoPublish?: boolean
  lastRun?: string
  lastSummary?: string
}

export function IntegrationsManager() {
  const { locale } = useSite()
  const zh = locale.startsWith('zh')
  const [forbidden, setForbidden] = useState(false)
  const [loading, setLoading] = useState(true)
  const [webhooks, setWebhooks] = useState<WebhookRow[]>([])
  const [redirects, setRedirects] = useState<RedirectRow[]>([])
  const [vaultJobs, setVaultJobs] = useState<VaultJobRow[]>([])
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // MCP state
  const [origin, setOrigin] = useState('https://your-site.example')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)
  const [toolSearch, setToolSearch] = useState('')
  const [toolGroup, setToolGroup] = useState<ToolGroup>('all')

  // New Webhook form
  const [whName, setWhName] = useState('')
  const [whChannel, setWhChannel] = useState('custom')
  const [whUrl, setWhUrl] = useState('')
  const [whPostEvent, setWhPostEvent] = useState(true)
  const [whAnnEvent, setWhAnnEvent] = useState(false)
  const [submittingWh, setSubmittingWh] = useState(false)

  // New Redirect form
  const [rdFrom, setRdFrom] = useState('')
  const [rdTo, setRdTo] = useState('')
  const [rdCode, setRdCode] = useState('308')
  const [submittingRd, setSubmittingRd] = useState(false)

  // Backup restore state
  const [restoreStrategy, setRestoreStrategy] = useState<'skip' | 'overwrite'>('skip')
  const [restoreSettings, setRestoreSettings] = useState(false)
  const [restoring, setRestoring] = useState(false)
  const [restoreReport, setRestoreReport] = useState<string | null>(null)

  useEffect(() => {
    if (typeof window !== 'undefined') setOrigin(window.location.origin)
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/console/integrations', { cache: 'no-store' })
      if (res.status === 403) {
        setForbidden(true)
        setLoading(false)
        return
      }
      if (!res.ok) throw new Error(zh ? '加载集成数据失败' : 'Failed to load integrations')
      const data = (await res.json()) as {
        webhooks?: WebhookRow[]
        redirects?: RedirectRow[]
        vaultJobs?: VaultJobRow[]
      }
      setWebhooks(data.webhooks || [])
      setRedirects(data.redirects || [])
      setVaultJobs(data.vaultJobs || [])
    } catch (err) {
      setError(err instanceof Error ? err.message : zh ? '加载失败' : 'Load failed')
    } finally {
      setLoading(false)
    }
  }, [zh])

  useEffect(() => {
    void load()
  }, [load])

  const filteredTools = useMemo(() => {
    const q = toolSearch.trim().toLowerCase()
    return MCP_TOOLS.filter((tool) => {
      if (toolGroup !== 'all' && tool.group !== toolGroup) return false
      if (!q) return true
      return `${tool.name} ${tool.zhDesc} ${tool.enDesc}`.toLowerCase().includes(q)
    })
  }, [toolGroup, toolSearch])

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedKey(key)
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800)
    } catch {
      setError(zh ? '复制失败' : 'Copy failed')
    }
  }

  async function createWebhook(e: React.FormEvent) {
    e.preventDefault()
    if (!whName.trim() || !whUrl.trim()) return
    const events: string[] = []
    if (whPostEvent) events.push('post.published')
    if (whAnnEvent) events.push('announcement.published')
    setSubmittingWh(true)
    setError(null)
    setNotice(null)
    try {
      const res = await fetch('/api/console/integrations', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          kind: 'webhook',
          name: whName.trim(),
          channel: whChannel,
          url: whUrl.trim(),
          events: events.length ? events : ['post.published'],
        }),
      })
      const data = (await res.json().catch(() => null)) as { error?: string } | null
      if (!res.ok) throw new Error(data?.error || (zh ? '创建 Webhook 失败' : 'Failed to create webhook'))
      setWhName('')
      setWhUrl('')
      setNotice(zh ? '已添加 Webhook 通道' : 'Webhook created')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : zh ? '创建失败' : 'Failed')
    } finally {
      setSubmittingWh(false)
    }
  }

  async function createRedirect(e: React.FormEvent) {
    e.preventDefault()
    if (!rdFrom.trim() || !rdTo.trim()) return
    setSubmittingRd(true)
    setError(null)
    setNotice(null)
    try {
      const res = await fetch('/api/console/integrations', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          kind: 'redirect',
          from: rdFrom.trim(),
          to: rdTo.trim(),
          code: rdCode,
        }),
      })
      const data = (await res.json().catch(() => null)) as { error?: string } | null
      if (!res.ok) throw new Error(data?.error || (zh ? '创建重定向规则失败' : 'Failed to create redirect'))
      setRdFrom('')
      setRdTo('')
      setNotice(zh ? '已添加重定向规则' : 'Redirect rule created')
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : zh ? '创建失败' : 'Failed')
    } finally {
      setSubmittingRd(false)
    }
  }

  async function toggleIntegration(kind: 'webhook' | 'redirect', id: number, active: boolean) {
    setError(null)
    try {
      const res = await fetch('/api/console/integrations', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind, id, active }),
      })
      if (!res.ok) throw new Error(zh ? '状态更新失败' : 'Update failed')
      if (kind === 'webhook') {
        setWebhooks((prev) => prev.map((w) => (w.id === id ? { ...w, active } : w)))
      } else {
        setRedirects((prev) => prev.map((r) => (r.id === id ? { ...r, active } : r)))
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : zh ? '更新失败' : 'Update failed')
    }
  }

  async function deleteIntegration(kind: 'webhook' | 'redirect', id: number) {
    const ok = window.confirm(zh ? '确认删除该规则？' : 'Delete this entry?')
    if (!ok) return
    setError(null)
    try {
      const res = await fetch('/api/console/integrations', {
        method: 'DELETE',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind, id }),
      })
      if (!res.ok) throw new Error(zh ? '删除失败' : 'Delete failed')
      if (kind === 'webhook') setWebhooks((prev) => prev.filter((w) => w.id !== id))
      else setRedirects((prev) => prev.filter((r) => r.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : zh ? '删除失败' : 'Delete failed')
    }
  }

  async function handleRestoreFile(file: File) {
    setRestoring(true)
    setError(null)
    setRestoreReport(null)
    try {
      const text = await file.text()
      const backup = JSON.parse(text) as unknown
      const res = await fetch('/api/admin/import', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          strategy: restoreStrategy,
          restoreSettings,
          backup,
        }),
      })
      const data = (await res.json().catch(() => null)) as {
        error?: string
        settingsRestored?: boolean
        summary?: Record<string, { created: number; updated: number; skipped: number; errors: number }>
      } | null
      if (!res.ok) throw new Error(data?.error || (zh ? '导入备份失败' : 'Import failed'))
      const lines = Object.entries(data?.summary || {}).map(
        ([col, s]) => `${col}: +${s.created} / ~${s.updated} / skip ${s.skipped}${s.errors ? ` / err ${s.errors}` : ''}`,
      )
      setRestoreReport(
        `${zh ? '恢复完成' : 'Restore complete'}${data?.settingsRestored ? (zh ? '（含站点设置）' : ' (with site settings)') : ''}${
          lines.length ? ` — ${lines.join(' · ')}` : ''
        }`,
      )
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : zh ? '导入失败' : 'Import failed')
    } finally {
      setRestoring(false)
    }
  }

  const mcpJsonSnippet = JSON.stringify(
    {
      mcpServers: {
        deltaprism: {
          url: `${origin}/api/mcp`,
          headers: {
            Authorization: 'users API-Key <YOUR_API_KEY>',
          },
        },
      },
    },
    null,
    2,
  )

  if (forbidden) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-14 text-center">
          <ShieldAlert className="mb-3 h-8 w-8 text-amber-500" />
          <h2 className="text-base font-semibold text-[var(--ink)]">
            {zh ? '需要管理员权限' : 'Administrator Access Required'}
          </h2>
          <p className="mt-1 max-w-md text-xs text-[var(--dim)]">
            {zh
              ? 'MCP 工具接入、Webhook 通道、URL 重定向与站点全量备份恢复仅对管理员账号开放。'
              : 'MCP endpoints, webhooks, URL redirects, and full backup/restore tools are restricted to administrator accounts.'}
          </p>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold tracking-tight text-[var(--c-fg)]">
          {zh ? '集成与运维' : 'Integrations & Operations'}
        </h2>
        <p className="mt-0.5 text-xs text-[var(--c-fg-muted)]">
          {zh
            ? '一站式接入 AI Agent MCP 工具集、配置 Webhook 事件推送、管理重定向规则与全量备份同步。'
            : 'Connect AI agents via MCP, configure outbound webhooks, manage URL redirects, and run backups or Obsidian Vault sync.'}
        </p>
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

      <Tabs defaultValue="mcp">
        <TabsList>
          <TabsTrigger value="mcp">
            <Cpu className="h-3.5 w-3.5" />
            <span>{zh ? `MCP 工具中心 (${MCP_TOOLS.length})` : `MCP Center (${MCP_TOOLS.length})`}</span>
          </TabsTrigger>
          <TabsTrigger value="webhooks">
            <WebhookIcon className="h-3.5 w-3.5" />
            <span>Webhooks ({webhooks.length})</span>
          </TabsTrigger>
          <TabsTrigger value="redirects">
            <CornerUpRight className="h-3.5 w-3.5" />
            <span>{zh ? `重定向 (${redirects.length})` : `Redirects (${redirects.length})`}</span>
          </TabsTrigger>
          <TabsTrigger value="backup">
            <Database className="h-3.5 w-3.5" />
            <span>{zh ? '备份与 Vault' : 'Backup & Vault'}</span>
          </TabsTrigger>
        </TabsList>

        {/* MCP TAB */}
        <TabsContent value="mcp" className="space-y-5">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{zh ? 'MCP 接入端点' : 'MCP Endpoints'}</CardTitle>
                <CardDescription>
                  {zh
                    ? '支持 Streamable HTTP 与 SSE 双协议；认证使用管理员账号生成的 API Key。'
                    : 'Supports Streamable HTTP and SSE transports using your Payload User API Key.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { key: 'http', label: 'Streamable HTTP', value: `${origin}/api/mcp` },
                  { key: 'sse', label: 'SSE Endpoint', value: `${origin}/api/mcp/sse` },
                ].map((ep) => (
                  <div
                    key={ep.key}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--panel)]/60 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-medium text-[var(--dim)]">{ep.label}</div>
                      <code className="block truncate text-xs text-[var(--ink)]">{ep.value}</code>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => void copyText(ep.key, ep.value)}>
                      {copiedKey === ep.key ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                ))}
                <div className="pt-1">
                  <Button variant="outline" size="sm" asChild>
                    <a href="/admin/account" target="_blank" rel="noopener noreferrer">
                      <span>{zh ? '前往个人账号生成 / 重置 API Key' : 'Manage API Key in Account'}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-start justify-between space-y-0">
                <div>
                  <CardTitle>{zh ? '客户端配置片段' : 'Client Config Snippet'}</CardTitle>
                  <CardDescription>
                    {zh ? '适用于 Claude Desktop / Cursor / Windsurf 等 MCP 客户端。' : 'Drop into Claude Desktop, Cursor, or any MCP client.'}
                  </CardDescription>
                </div>
                <Button size="sm" variant="outline" onClick={() => void copyText('json', mcpJsonSnippet)}>
                  {copiedKey === 'json' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-500" />
                      <span>{zh ? '已复制' : 'Copied'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>{zh ? '复制 JSON' : 'Copy JSON'}</span>
                    </>
                  )}
                </Button>
              </CardHeader>
              <CardContent>
                <pre className="max-h-44 overflow-auto rounded-xl border border-[var(--line)] bg-[var(--panel)] p-3 text-[11px] leading-relaxed text-[var(--ink)]">
                  <code>{mcpJsonSnippet}</code>
                </pre>
              </CardContent>
            </Card>
          </div>

          {/* Searchable MCP Tool Catalog */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle>{zh ? `可用工具目录（${filteredTools.length}/${MCP_TOOLS.length}）` : `Tool Catalog (${filteredTools.length}/${MCP_TOOLS.length})`}</CardTitle>
                  <CardDescription>
                    {zh ? '按模块或关键词检索全部内置 MCP 工具能力。' : 'Filter every built-in MCP tool by domain or keyword.'}
                  </CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-52">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--dim)]" />
                    <Input
                      value={toolSearch}
                      onChange={(e) => setToolSearch(e.target.value)}
                      placeholder={zh ? '搜索工具名...' : 'Search tools...'}
                      className="h-8 pl-8 text-xs"
                    />
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {(
                      [
                        ['all', zh ? '全部' : 'All'],
                        ['posts', zh ? '文章' : 'Posts'],
                        ['content', zh ? '内容' : 'Content'],
                        ['org', zh ? '组织' : 'Org'],
                        ['system', zh ? '系统' : 'System'],
                      ] as const
                    ).map(([g, label]) => (
                      <Button
                        key={g}
                        size="sm"
                        variant={toolGroup === g ? 'primary' : 'outline'}
                        className="h-8 px-2.5 text-xs"
                        onClick={() => setToolGroup(g)}
                      >
                        {label}
                      </Button>
                    ))}
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
                {filteredTools.map((tool) => (
                  <div
                    key={tool.name}
                    className="rounded-xl border border-[var(--line)] bg-[var(--panel)]/40 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <code className="truncate text-xs font-semibold text-[var(--ink)]">{tool.name}</code>
                      <Badge
                        variant={
                          tool.kind === 'delete' ? 'destructive' : tool.kind === 'write' ? 'warning' : 'secondary'
                        }
                        className="shrink-0 text-[10px]"
                      >
                        {zh ? tool.zhLabel : tool.enLabel}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--dim)]">
                      {zh ? tool.zhDesc : tool.enDesc}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* WEBHOOKS TAB */}
        <TabsContent value="webhooks" className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>{zh ? '新建 Webhook 通道' : 'Add Webhook'}</CardTitle>
              <CardDescription>
                {zh
                  ? '文章或首页公告发布时自动发送签名 JSON 通知至 Slack、Discord、飞书或自定义接收服务。'
                  : 'Deliver signed JSON notifications to Slack, Discord, Feishu, or custom receivers on publish.'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void createWebhook(e)} className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="space-y-1 md:col-span-3">
                  <Label htmlFor="wh-name">{zh ? '名称' : 'Name'}</Label>
                  <Input
                    id="wh-name"
                    required
                    value={whName}
                    onChange={(e) => setWhName(e.target.value)}
                    placeholder={zh ? '如：飞书发布群' : 'e.g. Release Bot'}
                  />
                </div>
                <div className="space-y-1 md:col-span-3">
                  <Label htmlFor="wh-channel">{zh ? '通道类型' : 'Channel'}</Label>
                  <select
                    id="wh-channel"
                    value={whChannel}
                    onChange={(e) => setWhChannel(e.target.value)}
                    className="h-8 w-full rounded-md border border-[var(--c-hairline)] bg-[var(--c-canvas)] px-2.5 text-[13px] text-[var(--c-fg)]"
                  >
                    <option value="custom">{zh ? '自定义 JSON' : 'Custom JSON'}</option>
                    <option value="feishu">{zh ? '飞书 / Lark' : 'Feishu / Lark'}</option>
                    <option value="slack">Slack</option>
                    <option value="discord">Discord</option>
                    <option value="telegram">Telegram</option>
                  </select>
                </div>
                <div className="space-y-1 md:col-span-6">
                  <Label htmlFor="wh-url">{zh ? '接收地址 (HTTPS)' : 'Target URL'}</Label>
                  <Input
                    id="wh-url"
                    type="url"
                    required
                    value={whUrl}
                    onChange={(e) => setWhUrl(e.target.value)}
                    placeholder="https://hooks.example.com/..."
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1 md:col-span-12">
                  <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--ink)]">
                    <label className="inline-flex items-center gap-2">
                      <input type="checkbox" checked={whPostEvent} onChange={(e) => setWhPostEvent(e.target.checked)} />
                      <span>post.published</span>
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <input type="checkbox" checked={whAnnEvent} onChange={(e) => setWhAnnEvent(e.target.checked)} />
                      <span>announcement.published</span>
                    </label>
                  </div>
                  <Button type="submit" variant="primary" size="sm" disabled={submittingWh}>
                    <Plus className="h-3.5 w-3.5" />
                    <span>{zh ? '添加通道' : 'Add Webhook'}</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0">
              {loading ? (
                <div className="p-8 text-center text-sm text-[var(--dim)]">{zh ? '加载中...' : 'Loading...'}</div>
              ) : webhooks.length === 0 ? (
                <div className="p-10 text-center text-sm text-[var(--dim)]">
                  {zh ? '暂未配置 Webhook 通道' : 'No webhooks configured yet'}
                </div>
              ) : (
                <div className="divide-y divide-[var(--line)]">
                  {webhooks.map((w) => (
                    <div key={w.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm text-[var(--ink)]">{w.name}</span>
                          <Badge variant="outline" className="text-[10px] uppercase">
                            {w.channel}
                          </Badge>
                          {w.events.map((ev) => (
                            <Badge key={ev} variant="secondary" className="text-[10px]">
                              {ev}
                            </Badge>
                          ))}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[var(--dim)]">{w.url}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={w.active}
                          onCheckedChange={(checked) => void toggleIntegration('webhook', w.id, checked)}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-red-500 hover:bg-red-500/10"
                          onClick={() => void deleteIntegration('webhook', w.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* REDIRECTS TAB */}
        <TabsContent value="redirects" className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>{zh ? '新建 URL 重定向' : 'Add URL Redirect'}</CardTitle>
              <CardDescription>
                {zh ? '将旧文章路径或短链永久跳转到新地址，保障 SEO 权重不流失。' : 'Map legacy paths or short links to new destinations with 301/308 redirects.'}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void createRedirect(e)} className="grid grid-cols-1 gap-3 md:grid-cols-12">
                <div className="space-y-1 md:col-span-4">
                  <Label htmlFor="rd-from">{zh ? '来源路径' : 'From Path'}</Label>
                  <Input
                    id="rd-from"
                    required
                    value={rdFrom}
                    onChange={(e) => setRdFrom(e.target.value)}
                    placeholder="/old-blog-slug"
                  />
                </div>
                <div className="space-y-1 md:col-span-5">
                  <Label htmlFor="rd-to">{zh ? '目标路径或 URL' : 'Destination'}</Label>
                  <Input
                    id="rd-to"
                    required
                    value={rdTo}
                    onChange={(e) => setRdTo(e.target.value)}
                    placeholder="/news/new-article"
                  />
                </div>
                <div className="space-y-1 md:col-span-2">
                  <Label htmlFor="rd-code">{zh ? '状态码' : 'Status'}</Label>
                  <select
                    id="rd-code"
                    value={rdCode}
                    onChange={(e) => setRdCode(e.target.value)}
                    className="h-8 w-full rounded-md border border-[var(--c-hairline)] bg-[var(--c-canvas)] px-2.5 text-[13px] text-[var(--c-fg)]"
                  >
                    <option value="308">308</option>
                    <option value="301">301</option>
                    <option value="307">307</option>
                    <option value="302">302</option>
                  </select>
                </div>
                <div className="flex items-end md:col-span-1">
                  <Button type="submit" variant="primary" size="default" className="w-full" disabled={submittingRd}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-0">
              {redirects.length === 0 ? (
                <div className="p-10 text-center text-sm text-[var(--dim)]">
                  {zh ? '暂无重定向规则' : 'No redirects configured yet'}
                </div>
              ) : (
                <div className="divide-y divide-[var(--line)]">
                  {redirects.map((r) => (
                    <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <code className="rounded bg-[var(--panel)] px-2 py-0.5 text-xs text-[var(--ink)]">{r.from}</code>
                        <span className="text-[var(--dim)]">→</span>
                        <code className="rounded bg-[var(--panel)] px-2 py-0.5 text-xs text-[var(--accent)]">{r.to}</code>
                        <Badge variant="outline" className="text-[10px]">
                          {r.code}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={r.active}
                          onCheckedChange={(checked) => void toggleIntegration('redirect', r.id, checked)}
                        />
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-red-500 hover:bg-red-500/10"
                          onClick={() => void deleteIntegration('redirect', r.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* BACKUP & VAULT TAB */}
        <TabsContent value="backup" className="space-y-5">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{zh ? '全站 JSON 备份与恢复' : 'Full JSON Backup & Restore'}</CardTitle>
                <CardDescription>
                  {zh
                    ? '一键导出全部文章、页面、实验报告、订阅者、成员、Webhook 与站点配置。'
                    : 'Export or restore all posts, pages, studies, subscribers, members, webhooks, and site settings.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="primary" size="sm" asChild>
                    <a href="/api/admin/export" download>
                      <Download className="h-3.5 w-3.5" />
                      <span>{zh ? '导出全站备份 (.json)' : 'Download Backup (.json)'}</span>
                    </a>
                  </Button>
                </div>

                <div className="space-y-3 rounded-xl border border-[var(--line)] bg-[var(--panel)]/45 p-4">
                  <div className="text-xs font-medium text-[var(--ink)]">{zh ? '从 JSON 文件恢复' : 'Restore from JSON Backup'}</div>
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <label className="inline-flex items-center gap-2">
                      <span className="text-[var(--dim)]">{zh ? '冲突策略：' : 'Conflict:'}</span>
                      <select
                        value={restoreStrategy}
                        onChange={(e) => setRestoreStrategy(e.target.value as 'skip' | 'overwrite')}
                        className="h-8 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2 text-xs text-[var(--ink)]"
                      >
                        <option value="skip">{zh ? '跳过已存在记录 (skip)' : 'Skip existing'}</option>
                        <option value="overwrite">{zh ? '覆盖已存在记录 (overwrite)' : 'Overwrite existing'}</option>
                      </select>
                    </label>
                    <label className="inline-flex items-center gap-2">
                      <Switch checked={restoreSettings} onCheckedChange={setRestoreSettings} />
                      <span className="text-[var(--dim)]">{zh ? '同时覆盖站点设置' : 'Restore site settings'}</span>
                    </label>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-xs font-medium text-[var(--ink)] hover:bg-[var(--panel)]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{restoring ? (zh ? '恢复中...' : 'Restoring...') : zh ? '选择备份 JSON 文件并导入' : 'Select JSON File to Import'}</span>
                    <input
                      type="file"
                      accept="application/json,.json"
                      className="hidden"
                      disabled={restoring}
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (file) void handleRestoreFile(file)
                        e.target.value = ''
                      }}
                    />
                  </label>
                  {restoreReport && (
                    <p className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300">
                      {restoreReport}
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{zh ? 'Obsidian Vault 导出与 Git 同步' : 'Obsidian Vault Export & Git Sync'}</CardTitle>
                <CardDescription>
                  {zh
                    ? '将站内文章打包为带 YAML Frontmatter 的 Obsidian Vault ZIP，或配置定时 Git 仓库同步任务。'
                    : 'Export posts as an Obsidian Vault ZIP with YAML frontmatter, or manage Git repository sync jobs.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="outline" size="sm" asChild>
                    <a href="/api/vault?export=1&lang=zh-CN" download>
                      <FolderSync className="h-3.5 w-3.5" />
                      <span>{zh ? '导出中文 Vault (.zip)' : 'Export ZH Vault (.zip)'}</span>
                    </a>
                  </Button>
                  <Button variant="outline" size="sm" asChild>
                    <a href="/api/vault?export=1&lang=en" download>
                      <FolderSync className="h-3.5 w-3.5" />
                      <span>{zh ? '导出英文 Vault (.zip)' : 'Export EN Vault (.zip)'}</span>
                    </a>
                  </Button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--ink)]">
                      {zh ? `Git 同步任务 (${vaultJobs.length})` : `Git Sync Jobs (${vaultJobs.length})`}
                    </span>
                    <a
                      href="/admin/collections/vault-jobs"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline"
                    >
                      <span>{zh ? '配置同步任务' : 'Configure Jobs'}</span>
                      <ArrowUpRight className="h-3 w-3" />
                    </a>
                  </div>
                  {vaultJobs.length === 0 ? (
                    <p className="rounded-xl border border-[var(--line)] bg-[var(--panel)]/40 px-3 py-4 text-xs text-[var(--dim)]">
                      {zh ? '尚未配置 Git 自动同步任务。' : 'No Vault Git sync jobs configured yet.'}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {vaultJobs.map((job) => (
                        <div
                          key={job.id}
                          className="rounded-xl border border-[var(--line)] bg-[var(--panel)]/40 px-3 py-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-[var(--ink)]">{job.name || job.repo || `#${job.id}`}</span>
                            <Badge variant={job.active ? 'success' : 'secondary'}>
                              {job.active ? (zh ? '已启用' : 'Active') : zh ? '暂停' : 'Paused'}
                            </Badge>
                          </div>
                          {job.lastSummary && <p className="mt-1 text-[var(--dim)]">{job.lastSummary}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
