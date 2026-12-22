'use client'

import React, { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { SubscriptionFields } from './subscription-fields'
import { readPreferences, type Preferences } from '@/lib/subscription-preferences'
import { Check, Mail, Rss, SlidersHorizontal, X } from 'lucide-react'
import { useOptions } from '@/components/site-options'
import { useSite } from './theme-provider'

export function SubscribeBand() {
  const { locale } = useSite()
  const { copy } = useOptions()
  const isZh = locale.startsWith('zh')
  const [message, setMessage] = useState('')
  const [email, setEmail] = useState('')
  const [subscribedEmail, setSubscribedEmail] = useState('')
  const [manageKey, setManageKey] = useState('')
  const [preferences, setPreferences] = useState<Preferences>(() => readPreferences({ locale }))
  const [status, setStatus] = useState<'idle' | 'submitting' | 'done' | 'error'>('idle')
  const [modalOpen, setModalOpen] = useState(false)
  const [prefState, setPrefState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  useEffect(() => {
    if (!modalOpen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setModalOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [modalOpen])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    const target = email.trim()
    if (!target) return
    setStatus('submitting')
    setMessage('')
    const defaults = readPreferences({ locale })
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: target, ...defaults }),
      })
      const payload = await res.json().catch(() => null)
      if (!res.ok) {
        setMessage(typeof payload?.error === 'string' ? payload.error : 'delivery')
        setStatus('error')
        return
      }
      setSubscribedEmail(target)
      setManageKey(typeof payload?.key === 'string' ? payload.key : '')
      setPreferences(payload?.preferences ? readPreferences(payload.preferences) : defaults)
      setPrefState('idle')
      setStatus('done')
      setEmail('')
      setModalOpen(true)
    } catch {
      setMessage('network')
      setStatus('error')
    }
  }

  const savePreferences = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!preferences.categories.length) return
    if (!manageKey) {
      setPrefState('saved')
      setModalOpen(false)
      return
    }
    setPrefState('saving')
    try {
      const res = await fetch('/api/subscribe/preferences', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: manageKey, preferences }),
      })
      if (!res.ok) {
        setPrefState('error')
        return
      }
      const saved = await res.json().catch(() => null)
      if (saved) setPreferences(readPreferences(saved))
      setPrefState('saved')
      setModalOpen(false)
    } catch {
      setPrefState('error')
    }
  }

  return (
    <section
      aria-label={isZh ? '订阅更新' : 'Subscribe'}
      className="rounded-[28px] border border-[var(--line)] p-7 text-left sm:p-10"
      style={{ background: 'linear-gradient(135deg, var(--panel), var(--surface) 72%)' }}
    >
      <div className="grid gap-8 md:grid-cols-[minmax(0,1fr)_minmax(310px,430px)] md:items-center md:gap-10">
        <div className="min-w-0">
          <div className="dp-kicker inline-flex items-center gap-2 text-[var(--accent)]">
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isZh ? '信息推送' : 'Subscriptions'}</span>
          </div>
          <h2 className="mt-2.5 text-2xl font-medium dp-title sm:text-3xl">
            {copy('subscribeTitle') || (isZh ? '订阅最新文章' : 'Get new posts by email')}
          </h2>
          <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-[var(--dim)]">
            {copy('subscribeIntro') || (isZh
              ? '支持邮件订阅，或直接使用 RSS / Atom / JSON Feed 接入任意阅读器与 Webhook。'
              : 'Subscribe by email, or plug our RSS, Atom, and JSON Feeds directly into your reader or webhooks.')}
          </p>
        </div>

        <div className="min-w-0">
          {status === 'done' ? (
            <div className="rounded-2xl border border-[var(--accent)]/35 bg-[var(--surface)] p-4">
              <div className="flex items-start gap-2.5 text-sm font-medium text-[var(--accent)]">
                <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span role="status">
                  {prefState === 'saved'
                    ? (isZh ? '订阅成功，偏好设置已保存。' : 'Subscribed and preferences saved.')
                    : (isZh ? '订阅成功。你可随时调整推送偏好，或通过邮件底部链接修改。' : 'Subscribed. Customize preferences below or anytime via your email link.')}
                </span>
              </div>
              {manageKey && (
                <button
                  type="button"
                  onClick={() => { setPrefState('idle'); setModalOpen(true) }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--panel)] px-3.5 py-1.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isZh ? '调整订阅偏好' : 'Edit preferences'}</span>
                </button>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (status === 'error') setStatus('idle')
                  }}
                  placeholder={isZh ? '输入你的邮箱地址' : 'you@example.com'}
                  aria-label="Email"
                  className="min-h-[46px] flex-1 rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 text-sm text-[var(--ink)] outline-none transition-colors placeholder:text-[var(--dim)]/80 focus:border-[var(--accent)]"
                />
                <button
                  type="submit"
                  disabled={status === 'submitting'}
                  className="min-h-[46px] shrink-0 rounded-full bg-[var(--ink)] px-6 text-sm font-medium text-[var(--surface)] transition-opacity hover:opacity-85 disabled:opacity-50"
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
            </form>
          )}
          {status === 'error' && (
            <p role="alert" className="mt-2.5 text-sm text-amber-600 dark:text-amber-400">
              {message === 'already_subscribed'
                ? (isZh ? '该邮箱已订阅，请通过邮件底部的链接修改偏好。' : 'Already subscribed. Use the preferences link in your email.')
                : message === 'disabled' ? (isZh ? '邮件订阅暂未开启，请使用下方订阅源。' : 'Email is unavailable. Use a feed below.')
                : message === 'invalid' ? (isZh ? '请检查邮箱地址。' : 'Check the email address.')
                : (isZh ? '订阅失败，请稍后重试。' : 'Subscription failed. Please try again later.')}
            </p>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-[var(--line)]/70 pt-3.5 text-xs text-[var(--dim)]">
            <a href={'/rss.xml' + (isZh ? '?lang=zh' : '')} className="inline-flex items-center gap-1.5 transition-colors hover:text-[var(--accent)]">
              <Rss className="h-3.5 w-3.5" aria-hidden="true" />
              RSS 2.0
            </a>
            <a href={'/atom.xml' + (isZh ? '?lang=zh' : '')} className="transition-colors hover:text-[var(--accent)]">
              Atom 1.0
            </a>
            <a href={'/feed.json' + (isZh ? '?lang=zh' : '')} className="transition-colors hover:text-[var(--accent)]">
              JSON Feed
            </a>
          </div>
        </div>
      </div>

      {modalOpen && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          onClick={(event) => { if (event.target === event.currentTarget) setModalOpen(false) }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="dp-sub-pref-title"
            className="w-full max-w-lg overflow-hidden rounded-[26px] border border-[var(--line)] bg-[var(--surface)] text-left shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[var(--line)] px-6 py-5">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isZh ? '订阅成功' : 'Subscribed'}</span>
                  {subscribedEmail && <span className="text-[var(--dim)]">· {subscribedEmail}</span>}
                </div>
                <h3 id="dp-sub-pref-title" className="mt-1 text-xl font-medium dp-title text-[var(--ink)]">
                  {isZh ? '设置你的订阅偏好' : 'Customize your email preferences'}
                </h3>
              </div>
              <button
                type="button"
                aria-label={isZh ? '关闭弹窗' : 'Close'}
                onClick={() => setModalOpen(false)}
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-[var(--dim)] transition-colors hover:bg-[var(--panel)] hover:text-[var(--ink)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={savePreferences} className="px-6 py-5">
              <SubscriptionFields value={preferences} change={setPreferences} zh={isZh} />
              {prefState === 'error' && (
                <p role="alert" className="mt-3 text-sm text-amber-600 dark:text-amber-400">
                  {isZh ? '偏好保存失败，请稍后重试或通过邮件底部链接调整。' : 'Could not save preferences. Try again or use the link in your email.'}
                </p>
              )}
              <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--line)] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[42px] rounded-full border border-[var(--line)] px-4 text-sm font-medium text-[var(--dim)] transition-colors hover:border-[var(--ink)]/30 hover:text-[var(--ink)]"
                >
                  {isZh ? '保持默认' : 'Keep defaults'}
                </button>
                <button
                  type="submit"
                  disabled={prefState === 'saving' || !preferences.categories.length}
                  className="min-h-[42px] rounded-full bg-[var(--ink)] px-5 text-sm font-medium text-[var(--surface)] transition-opacity hover:opacity-85 disabled:opacity-50"
                >
                  {prefState === 'saving'
                    ? (isZh ? '保存中...' : 'Saving...')
                    : (isZh ? '保存偏好' : 'Save preferences')}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body,
      )}
    </section>
  )
}
