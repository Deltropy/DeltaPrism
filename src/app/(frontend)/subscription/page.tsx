'use client'

import { useEffect, useState } from 'react'
import { SubscriptionFields } from '@/components/subscription-fields'
import { useSite } from '@/components/theme-provider'
import type { Preferences } from '@/lib/subscription-preferences'

async function request(preferences?: Preferences): Promise<Preferences> {
  const res = await fetch('/api/subscribe/preferences', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key: location.hash.slice(1), preferences }),
  })
  if (!res.ok) throw Error('Subscription unavailable')
  return res.json()
}

export default function SubscriptionPage() {
  const zh = useSite().locale.startsWith('zh')
  const [preferences, set] = useState<Preferences>()
  const [status, update] = useState<'loading'|'ready'|'saving'|'saved'|'error'>('loading')
  useEffect(() => {
    let current = true
    request().then(data => { if (current) { set(data); update('ready') } })
      .catch(() => { if (current) update('error') })
    return () => { current = false }
  }, [])
  return <main className="mx-auto min-h-[65svh] max-w-xl px-6 py-24">
    <h1 className="dp-display mb-8 text-4xl">{zh ? '管理资讯订阅' : 'Email preferences'}</h1>
    {preferences && <fieldset disabled={status === 'saving'}>
      <SubscriptionFields zh={zh} value={preferences} change={data => { set(data); update('ready') }}/>
      <button className="my-4 rounded-full bg-[var(--ink)] px-6 py-3 text-[var(--surface)] disabled:opacity-50"
        disabled={!preferences.categories.length} onClick={async () => {
          update('saving')
          try { set(await request(preferences)); update('saved') } catch { update('error') }
        }}>{zh ? '保存偏好' : 'Save preferences'}</button>
    </fieldset>}
    <p role="status">{status === 'error' ? (zh ? '无法访问订阅，请使用最新邮件中的链接重试。' : 'Try again from the link in your latest email.')
      : status === 'saved' ? (zh ? '已保存。' : 'Saved.') : status === 'loading' || status === 'saving' ? '…' : ''}</p>
  </main>
}
