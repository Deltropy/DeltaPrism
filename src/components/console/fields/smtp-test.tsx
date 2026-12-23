'use client'

import { useState } from 'react'
import { useTranslation } from '@payloadcms/ui'

export function SmtpTest() {
  const { i18n } = useTranslation()
  const zh = (i18n?.language || 'zh').startsWith('zh')
  const t = (cn: string, en: string) => (zh ? cn : en)
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  const send = async () => {
    if (busy) return
    const address = email.trim()
    if (address.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(address)) {
      setStatus(t('请输入有效邮箱', 'Enter a valid email address'))
      return
    }
    setBusy(true)
    setStatus(t('正在发送…', 'Sending…'))
    try {
      const response = await fetch('/api/mail-test', {
        method: 'POST', credentials: 'include',
        headers: { 'content-type': 'application/json', 'x-mail-test': '1' },
        body: JSON.stringify({ email: address }),
      })
      const body = await response.json().catch(() => ({}))
      setStatus(response.ok && body.ok ? t('测试邮件已发送', 'Test email sent') : (body.error || t('发送失败', 'Failed to send')))
    } catch {
      setStatus(t('发送失败，请检查网络连接', 'Network error'))
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="field-type">
      <label className="field-label" htmlFor="smtp-test-email">{t('发送测试邮件', 'Send Test Email')}</label>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        <input id="smtp-test-email" type="text" inputMode="email" disabled={busy} value={email}
          onKeyDown={event => {
            if (event.key === 'Enter') { event.preventDefault(); void send() }
          }} onChange={event => { setEmail(event.target.value); setStatus('') }}
          placeholder="you@example.com"
          style={{ boxSizing: 'border-box', minWidth: 180, flex: '1 1 200px', padding: '10px 12px', border: '1px solid var(--theme-elevation-150)', borderRadius: 8, background: 'var(--theme-input-bg)' }} />
        <button type="button" disabled={busy} onClick={send} className="btn btn--style-primary btn--size-medium">{t('发送', 'Send')}</button>
      </div>
      <p role="status" className="field-description">{status || t('使用已保存的 SMTP 配置发送，请先保存修改。', 'Uses saved SMTP settings. Save changes before testing.')}</p>
    </div>
  )
}
