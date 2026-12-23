'use client'

import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import { useTranslation } from '@payloadcms/ui'
import { Check, CheckCircle2, Copy, KeyRound, Plug, Terminal, X, XCircle } from 'lucide-react'
import './mcp-center.css'

import { MCP_TOOLS, type ToolGroup } from './mcp-catalog'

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
          <Link href="/console/records/account" className="dp-btn dp-btn-sm" onClick={() => dialogRef.current?.close()}>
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
          <Link href="/console/records/account" className="dp-btn dp-btn-sm">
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
