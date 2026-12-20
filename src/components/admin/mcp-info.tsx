'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useTranslation } from '@payloadcms/ui'
import { Check, CheckCircle2, Copy, KeyRound, Plug, Terminal, X, XCircle } from 'lucide-react'
import './mcp-center.css'

type ToolGroup = 'all' | 'posts' | 'content' | 'org' | 'system'

type ToolItem = {
  name: string
  group: Exclude<ToolGroup, 'all'>
  kind: 'read' | 'write' | 'delete'
  zhLabel: string
  enLabel: string
  zhDesc: string
  enDesc: string
}

const MCP_TOOLS: ToolItem[] = [
  // Posts
  { name: 'posts_list', group: 'posts', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '按状态、分类、标签或关键词查询文章列表', enDesc: 'List posts filtered by status, category, tag, or query' },
  { name: 'posts_get', group: 'posts', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '按 ID 或 slug 读取单篇文章完整内容', enDesc: 'Read full localized content of a post by ID or slug' },
  { name: 'posts_create', group: 'posts', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '新建草稿或直接发布文章', enDesc: 'Create a draft or publish a new post' },
  { name: 'posts_update', group: 'posts', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '修改正文、译文、元数据或发布状态', enDesc: 'Update body, translations, metadata, or status' },
  { name: 'posts_delete', group: 'posts', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '永久删除文章', enDesc: 'Permanently delete a post' },
  { name: 'posts_bulk_update', group: 'posts', kind: 'write', zhLabel: '批量', enLabel: 'Bulk', zhDesc: '批量修改文章作者、分类、标签、置顶与发布状态', enDesc: 'Bulk update post authors, category, tags, featured, or status' },
  { name: 'posts_bulk_delete', group: 'posts', kind: 'delete', zhLabel: '批量删', enLabel: 'Bulk Del', zhDesc: '按 ID 或 slug 批量删除多篇文章', enDesc: 'Bulk delete posts by IDs or slugs' },
  // Pages & Announcements
  { name: 'pages_list', group: 'content', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '查询所有页面与草稿', enDesc: 'List CMS pages and drafts' },
  { name: 'pages_get', group: 'content', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '读取单页详情与区块结构', enDesc: 'Read a page and its layout blocks' },
  { name: 'pages_create', group: 'content', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '新建自定义页面 (/p/slug)', enDesc: 'Create a custom page (/p/slug)' },
  { name: 'pages_update', group: 'content', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '更新页面标题、摘要或发布状态', enDesc: 'Update page title, description, or status' },
  { name: 'pages_delete', group: 'content', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '删除自定义页面（保护预设页）', enDesc: 'Delete a custom page (preset pages protected)' },
  { name: 'announcements_list', group: 'content', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '列出首页通知条', enDesc: 'List homepage announcements' },
  { name: 'announcements_create', group: 'content', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '新建或定时发布首页通知', enDesc: 'Create or schedule a homepage announcement' },
  { name: 'announcements_update', group: 'content', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '修改通知文案、链接或开关', enDesc: 'Update announcement copy, link, or active flag' },
  { name: 'announcements_delete', group: 'content', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '删除首页通知', enDesc: 'Delete an announcement' },
  { name: 'studies_list', group: 'content', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '列出实验报告', enDesc: 'List experiment studies' },
  { name: 'studies_get', group: 'content', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '读取单份实验报告详情', enDesc: 'Read a study by ID or slug' },
  { name: 'studies_create', group: 'content', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '新建实验报告与可视化指标', enDesc: 'Create a study with animated metrics' },
  { name: 'studies_update', group: 'content', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '更新实验报告内容或状态', enDesc: 'Update a study by ID or slug' },
  { name: 'studies_delete', group: 'content', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '删除实验报告', enDesc: 'Delete a study' },
  // Organization & Audience
  { name: 'members_list', group: 'org', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '查询组织成员资料', enDesc: 'List member profiles' },
  { name: 'members_update', group: 'org', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '编辑成员职务、简介与公开状态', enDesc: 'Update member role, bio, or directory visibility' },
  { name: 'users_list', group: 'org', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '查看后台账号与待审批列表', enDesc: 'List user accounts and pending sign-ups' },
  { name: 'users_approve', group: 'org', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '审批通过或拒绝新成员注册', enDesc: 'Approve or reject pending member sign-ups' },
  { name: 'subscribers_list', group: 'org', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '查询邮件订阅者列表', enDesc: 'List email subscribers' },
  { name: 'subscribers_delete', group: 'org', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '移除指定订阅邮箱', enDesc: 'Remove a subscriber by ID or email' },
  { name: 'links_list', group: 'org', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '查看友情链接列表', enDesc: 'List partner and friend links' },
  { name: 'links_create', group: 'org', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '新建友情链接', enDesc: 'Create a partner or friend link' },
  { name: 'links_delete', group: 'org', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '删除友情链接', enDesc: 'Delete a link by ID' },
  // Media, Settings & Integrations
  { name: 'site_stats', group: 'system', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '获取站点各模块实时统计数据', enDesc: 'Get live counts across all CMS collections' },
  { name: 'media_list', group: 'system', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '检索媒体库文件与附件', enDesc: 'List uploaded media assets' },
  { name: 'media_delete', group: 'system', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '删除指定媒体文件', enDesc: 'Delete a media asset by ID' },
  { name: 'site_settings_get', group: 'system', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '读取站点设置', enDesc: 'Read site settings' },
  { name: 'site_settings_update', group: 'system', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '按字段更新站点设置', enDesc: 'Patch site settings fields' },
  { name: 'mail_settings_get', group: 'system', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '读取 SMTP 邮件配置（不含密钥）', enDesc: 'Read SMTP settings (excludes secret)' },
  { name: 'mail_settings_update', group: 'system', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '更新 SMTP 配置与发信开关', enDesc: 'Update SMTP config and delivery toggle' },
  { name: 'webhooks_list', group: 'system', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '列出已配置的 Webhook 通道', enDesc: 'List configured notification webhooks' },
  { name: 'webhooks_create', group: 'system', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '新建发布事件 Webhook', enDesc: 'Create a publishing webhook' },
  { name: 'webhooks_update', group: 'system', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '修改 Webhook 地址、事件或启用状态', enDesc: 'Update webhook URL, events, or active flag' },
  { name: 'webhooks_delete', group: 'system', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '删除 Webhook', enDesc: 'Delete a webhook' },
  { name: 'redirects_list', group: 'system', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '查看站内重定向规则', enDesc: 'List URL redirect rules' },
  { name: 'redirects_create', group: 'system', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '新建 301/308 重定向规则', enDesc: 'Create a 301/308 redirect rule' },
  { name: 'redirects_delete', group: 'system', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '删除重定向规则', enDesc: 'Delete a redirect rule' },
  { name: 'collection_bulk_action', group: 'system', kind: 'write', zhLabel: '批量', enLabel: 'Bulk', zhDesc: '跨集合批量更新或删除（页面/通知/成员/账号审批/订阅/媒体/Webhook/重定向）', enDesc: 'Run bulk update or delete across any CMS collection' },
]

type ConfigTab = 'streamable' | 'sse' | 'curl'

function CopyButton({ value, label, copiedLabel }: { value: string; label: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard API may be unavailable on non-HTTPS origins.
    }
  }
  return (
    <button type="button" className="dp-btn dp-btn-sm" onClick={copy}>
      {copied ? <Check size={13} /> : <Copy size={13} />}
      <span>{copied ? copiedLabel : label}</span>
    </button>
  )
}

function McpModal({ open, onClose, origin, zh }: { open: boolean; onClose: () => void; origin: string; zh: boolean }) {
  const t = (cn: string, en: string) => (zh ? cn : en)
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [tab, setTab] = useState<ConfigTab>('streamable')
  const [toolGroup, setToolGroup] = useState<ToolGroup>('all')
  const [apiKey, setApiKey] = useState('')
  const [testing, setTesting] = useState(false)
  const [testResult, setTestResult] = useState<{ ok: boolean; text: string } | null>(null)

  const httpUrl = `${origin}/api/mcp`
  const sseUrl = `${origin}/api/mcp/sse`
  const tokenPlaceholder = apiKey.trim() || t('<管理员 API Key>', '<ADMIN_API_KEY>')

  const snippets: Record<ConfigTab, string> = {
    streamable: JSON.stringify(
      {
        mcpServers: {
          deltaprism: {
            url: httpUrl,
            headers: {
              Authorization: `Bearer ${tokenPlaceholder}`,
            },
          },
        },
      },
      null,
      2,
    ),
    sse: JSON.stringify(
      {
        mcpServers: {
          deltaprism: {
            url: sseUrl,
            headers: {
              Authorization: `Bearer ${tokenPlaceholder}`,
            },
          },
        },
      },
      null,
      2,
    ),
    curl: `curl -sS -X POST "${httpUrl}" \\
  -H "Content-Type: application/json" \\
  -H "Accept: application/json, text/event-stream" \\
  -H "Authorization: Bearer ${tokenPlaceholder}" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-03-26","capabilities":{},"clientInfo":{"name":"curl","version":"1.0"}}}'`,
  }

  async function runConnectionTest() {
    if (!apiKey.trim()) {
      setTestResult({ ok: false, text: t('请输入管理员 API Key（可在「个人账号」页生成）。', 'Enter an admin API key (generate one under Account).') })
      return
    }
    setTesting(true)
    setTestResult(null)
    try {
      const response = await fetch('/api/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json, text/event-stream',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method: 'initialize',
          params: {
            protocolVersion: '2025-03-26',
            capabilities: {},
            clientInfo: { name: 'deltaprism-admin-check', version: '1.0' },
          },
        }),
      })
      const raw = await response.text()
      if (!response.ok) {
        let message = `HTTP ${response.status}`
        try {
          const parsed = JSON.parse(raw)
          if (parsed?.error?.message) message = parsed.error.message
          else if (parsed?.error) message = String(parsed.error)
        } catch {
          if (raw.trim()) message = `${message}: ${raw.slice(0, 120)}`
        }
        setTestResult({ ok: false, text: t(`连接失败：${message}`, `Connection failed: ${message}`) })
        return
      }
      let serverLabel = 'DeltaPrism MCP'
      try {
        const jsonLine = raw
          .split('\n')
          .map((line) => line.replace(/^data:\s*/, '').trim())
          .find((line) => line.startsWith('{'))
        if (jsonLine) {
          const parsed = JSON.parse(jsonLine)
          const info = parsed?.result?.serverInfo
          if (info?.name) serverLabel = `${info.name} v${info.version || ''}`.trim()
        }
      } catch {
        // Ignore parse failures on valid 200 response
      }
      setTestResult({
        ok: true,
        text: t(`连接成功：${serverLabel}（${MCP_TOOLS.length} 个工具可用）`, `Connected to ${serverLabel} (${MCP_TOOLS.length} tools available).`),
      })
    } catch (err) {
      setTestResult({ ok: false, text: err instanceof Error ? err.message : t('网络请求失败', 'Network error') })
    } finally {
      setTesting(false)
    }
  }

  if (!open) return null

  return createPortal(
    <dialog
      className="dp-mcp-modal"
      aria-label={t('MCP 接入', 'MCP Server')}
      ref={(el) => {
        dialogRef.current = el
        if (el && !el.open) el.showModal()
      }}
      onClose={onClose}
    >
      <div className="dp-mcp-modal-head">
        <h2>
          <Plug size={18} />
          <span>{t('MCP 接入', 'MCP Server')}</span>
          <span className="dp-mcp-badge">{t('运行中', 'Active')}</span>
        </h2>
        <div style={{ display: 'flex', gap: '8px' }}>
          <Link href="/admin/account" className="dp-btn dp-btn-sm" onClick={() => dialogRef.current?.close()}>
            <KeyRound size={14} />
            <span>{t('管理 API Key', 'Manage API Key')}</span>
          </Link>
          <button type="button" className="dp-btn dp-btn-sm" aria-label={t('关闭', 'Close')} onClick={() => dialogRef.current?.close()}>
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="dp-mcp-modal-body">
        <section className="dp-mcp-section">
          <h4>{t('接口地址', 'Endpoints')}</h4>
          <div className="dp-mcp-endpoints">
            <div className="dp-mcp-endpoint">
              <div className="dp-mcp-endpoint-meta">
                <span>{t('Streamable HTTP（推荐）', 'Streamable HTTP (Recommended)')}</span>
                <code>{httpUrl}</code>
              </div>
              <CopyButton value={httpUrl} label={t('复制', 'Copy')} copiedLabel={t('已复制', 'Copied')} />
            </div>
            <div className="dp-mcp-endpoint">
              <div className="dp-mcp-endpoint-meta">
                <span>SSE</span>
                <code>{sseUrl}</code>
              </div>
              <CopyButton value={sseUrl} label={t('复制', 'Copy')} copiedLabel={t('已复制', 'Copied')} />
            </div>
          </div>
        </section>

        <section className="dp-mcp-section">
          <h4>{t('客户端配置', 'Client Config')}</h4>
          <div className="dp-mcp-tabs">
            <button type="button" className="dp-mcp-tab" aria-pressed={tab === 'streamable'} onClick={() => setTab('streamable')}>
              Claude / Cursor (HTTP)
            </button>
            <button type="button" className="dp-mcp-tab" aria-pressed={tab === 'sse'} onClick={() => setTab('sse')}>
              SSE
            </button>
            <button type="button" className="dp-mcp-tab" aria-pressed={tab === 'curl'} onClick={() => setTab('curl')}>
              cURL
            </button>
          </div>
          <div className="dp-mcp-code-wrap">
            <div className="dp-mcp-code-copy">
              <CopyButton value={snippets[tab]} label={t('复制', 'Copy')} copiedLabel={t('已复制', 'Copied')} />
            </div>
            <pre><code>{snippets[tab]}</code></pre>
          </div>
        </section>

        <section className="dp-mcp-section">
          <h4>{t('连接测试', 'Test Connection')}</h4>
          <div className="dp-mcp-test-row">
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={t('粘贴管理员 API Key（仅用于本次测试，不保存）', 'Paste admin API key (not stored)')}
              aria-label="Admin API Key"
            />
            <button type="button" className="dp-btn dp-btn-primary" disabled={testing} onClick={runConnectionTest}>
              <Terminal size={14} />
              <span>{testing ? t('测试中…', 'Testing…') : t('测试', 'Test')}</span>
            </button>
          </div>
          {testResult && (
            <div className="dp-mcp-test-status" data-ok={testResult.ok ? 'true' : 'false'} role="status">
              {testResult.ok ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
              <span>{testResult.text}</span>
            </div>
          )}
        </section>

        <section className="dp-mcp-section">
          <h4>{t(`可用工具（${MCP_TOOLS.length}）`, `Available Tools (${MCP_TOOLS.length})`)}</h4>
          <div className="dp-mcp-tabs">
            {(
              [
                ['all', t('全部', 'All')],
                ['posts', t('文章', 'Posts')],
                ['content', t('页面与通知', 'Pages & Notices')],
                ['org', t('组织与订阅', 'Org & Audience')],
                ['system', t('媒体与集成', 'Media & System')],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="dp-mcp-tab"
                aria-pressed={toolGroup === id}
                onClick={() => setToolGroup(id)}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="dp-mcp-tools">
            {MCP_TOOLS.filter((item) => toolGroup === 'all' || item.group === toolGroup).map((tool) => (
              <div key={tool.name} className="dp-mcp-tool">
                <div className="dp-mcp-tool-top">
                  <code>{tool.name}</code>
                  <span className="dp-mcp-tag" data-kind={tool.kind}>{zh ? tool.zhLabel : tool.enLabel}</span>
                </div>
                <p>{zh ? tool.zhDesc : tool.enDesc}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </dialog>,
    document.body,
  )
}

export function McpCenter() {
  const { i18n } = useTranslation()
  const zh = (i18n?.language || 'zh').startsWith('zh')
  const [open, setOpen] = useState(false)
  const [origin, setOrigin] = useState('')
  useEffect(() => {
    setOrigin(window.location.origin)
  }, [])
  return (
    <>
      <button type="button" className="dp-mcp-nav-btn" onClick={() => setOpen(true)}>
        <Plug size={15} />
        <span>{zh ? 'MCP 接入' : 'MCP Server'}</span>
        <span className="dp-mcp-dot" aria-hidden="true" />
      </button>
      {origin && <McpModal open={open} onClose={() => setOpen(false)} origin={origin} zh={zh} />}
    </>
  )
}

export function McpInfo() {
  const { i18n } = useTranslation()
  const zh = (i18n?.language || 'zh').startsWith('zh')
  const t = (cn: string, en: string) => (zh ? cn : en)
  const [origin, setOrigin] = useState('')
  const [open, setOpen] = useState(false)
  useEffect(() => {
    setOrigin(window.location.origin)
  }, [])

  if (!origin) return null

  return (
    <section className="dp-mcp-card" aria-label={t('MCP 接入', 'MCP Server')}>
      <div className="dp-mcp-card-head">
        <div className="dp-mcp-card-title">
          <Plug size={18} />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h3>{t('MCP 接入', 'MCP Server')}</h3>
              <span className="dp-mcp-badge">{t(`${MCP_TOOLS.length} 个工具`, `${MCP_TOOLS.length} tools`)}</span>
            </div>
            <p className="dp-mcp-card-desc">
              {t('使用管理员 API Key 接入 Claude、Cursor 等客户端，读写文章与站点配置。', 'Connect Claude, Cursor, or other MCP clients with an admin API key.')}
            </p>
          </div>
        </div>
        <div className="dp-mcp-card-actions">
          <Link href="/admin/account" className="dp-btn dp-btn-sm">
            <KeyRound size={13} />
            <span>{t('API Key', 'API Key')}</span>
          </Link>
          <button type="button" className="dp-btn dp-btn-primary dp-btn-sm" onClick={() => setOpen(true)}>
            <Terminal size={13} />
            <span>{t('配置与测试', 'Configure & Test')}</span>
          </button>
        </div>
      </div>

      <div className="dp-mcp-endpoints">
        <div className="dp-mcp-endpoint">
          <div className="dp-mcp-endpoint-meta">
            <span>Streamable HTTP</span>
            <code>{origin}/api/mcp</code>
          </div>
          <CopyButton value={`${origin}/api/mcp`} label={t('复制', 'Copy')} copiedLabel={t('已复制', 'Copied')} />
        </div>
        <div className="dp-mcp-endpoint">
          <div className="dp-mcp-endpoint-meta">
            <span>SSE</span>
            <code>{origin}/api/mcp/sse</code>
          </div>
          <CopyButton value={`${origin}/api/mcp/sse`} label={t('复制', 'Copy')} copiedLabel={t('已复制', 'Copied')} />
        </div>
      </div>

      <McpModal open={open} onClose={() => setOpen(false)} origin={origin} zh={zh} />
    </section>
  )
}
