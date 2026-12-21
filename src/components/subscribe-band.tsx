'use client'

import React, { useState } from 'react'
import { SubscriptionFields } from './subscription-fields'
import { readPreferences, type Preferences } from '@/lib/subscription-preferences'
import { Check, Mail, Rss } from 'lucide-react'
import { useOptions } from '@/components/site-options'
import { useSite } from './theme-provider'

export function SubscribeBand() {
  const { locale } = useSite()
  const { copy } = useOptions()
  const isZh = locale.startsWith('zh')
  const [message,setMessage] = useState('')
  const [email, setEmail] = useState('')
  const [custom, setCustom] = useState<Preferences>()
  const preferences = custom ?? readPreferences({ locale })
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.trim()) return
    setStatus('submitting')
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim(), ...preferences }),
      })
      if (!res.ok) {
        const { error } = await res.json().catch(() => ({ error: 'delivery' }))
        setMessage(error)
        setStatus('error')
        return
      }
      setStatus('done')
      setEmail('')
    } catch {
      setMessage('network')
      setStatus('error')
    }
  }

  return (
    <section
      aria-label={isZh ? '订阅更新' : 'Subscribe'}
      className="rounded-[28px] border border-[var(--line)] p-6 sm:p-10"
      style={{ background: 'linear-gradient(135deg, var(--panel), var(--surface) 75%)' }}
    >
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
        <div className="max-w-lg">
          <div className="dp-kicker inline-flex items-center gap-2 text-[var(--accent)]">
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isZh ? '信息推送' : 'Subscriptions'}</span>
          </div>
          <h2 className="mt-2.5 text-2xl font-medium dp-title sm:text-3xl">
            {copy('subscribeTitle') || (isZh ? '订阅最新文章' : 'Get new posts by email')}
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-[var(--dim)]">
            {copy('subscribeIntro') || (isZh
              ? '支持邮件订阅，或直接使用 RSS / Atom / JSON Feed 接入任意阅读器与 Webhook。'
              : 'Subscribe by email, or plug our RSS, Atom, and JSON Feeds directly into your reader or webhooks.')}
          </p>
        </div>

        <div className="w-full max-w-md">
          {status === 'done' ? (
            <div className="flex items-center gap-2.5 rounded-2xl border border-[var(--accent)]/40 bg-[var(--surface)] px-4 py-3.5 text-sm font-medium text-[var(--accent)]">
              <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span role="status">
                {isZh ? '订阅成功。可通过邮件底部链接调整偏好。' : 'Subscribed. Manage preferences from the link in your email.'}
              </span>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={isZh ? '输入你的邮箱地址' : 'you@example.com'}
                  aria-label="Email"
                  className="min-h-[44px] flex-1 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="submit"
                  disabled={status === 'submitting' || !preferences.categories.length}
                  className="min-h-[44px] rounded-full bg-[var(--ink)] px-5 text-sm font-medium text-[var(--surface)] transition-opacity hover:opacity-80 disabled:opacity-50"
                >
                  {status === 'submitting'
                    ? isZh
                      ? '提交中...'
                      : 'Saving...'
                    : copy('subscribeAction') || (isZh
                      ? '订阅更新'
                      : 'Subscribe')}
                </button>
              </div>
              <details className="mt-4 border-b border-[var(--line)] pb-3 text-sm">
                <summary className="cursor-pointer">{isZh ? '订阅偏好' : 'Email preferences'} · {preferences.categories.length}
                  {isZh ? ' 个分类' : ' topics'}{preferences.featuredOnly && (isZh ? ' · 仅置顶' : ' · Featured only')}</summary>
                <SubscriptionFields value={preferences} change={setCustom} zh={isZh}/>
              </details>
            </form>
          )}
          {status === 'error' && (
            <p role="alert" className="mt-2 text-sm text-amber-600 dark:text-amber-400">
              {message === 'already_subscribed'
                ? (isZh ? '该邮箱已订阅，请通过邮件底部的链接修改偏好。' : 'Already subscribed. Use the preferences link in your email.')
                : message === 'disabled' ? (isZh ? '邮件订阅暂未开启，请使用下方订阅源。' : 'Email is unavailable. Use a feed below.')
                : message === 'invalid' ? (isZh ? '请检查邮箱地址。' : 'Check the email address.')
                : (isZh ? '订阅失败，请稍后重试。' : 'Subscription failed. Please try again later.')}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[var(--dim)]">
            <a href={'/rss.xml'+(isZh?'?lang=zh':'')} className="inline-flex items-center gap-1 hover:text-[var(--accent)]">
              <Rss className="h-3 w-3" aria-hidden="true" />
              RSS 2.0
            </a>
            <a href={'/atom.xml'+(isZh?'?lang=zh':'')} className="hover:text-[var(--accent)]">
              Atom 1.0
            </a>
            <a href={'/feed.json'+(isZh?'?lang=zh':'')} className="hover:text-[var(--accent)]">
              JSON Feed
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
