'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ArrowLeft, Eye, EyeOff, Lock } from 'lucide-react'
import { useSite } from '@/components/theme-provider'
import { getCategoryLabel, pickPostLocale, type EditorialPost } from '@/lib/content/posts'

export function PostPasswordGate({ post }: { post: EditorialPost }) {
  const { locale } = useSite()
  const lang = pickPostLocale(locale)
  const zh = lang === 'zh'
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!password.trim()) return
    setSubmitting(true)
    setError('')
    try {
      const res = await fetch('/api/posts/unlock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug: post.slug, password }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({ error: 'wrong_password' }))
        if (data?.error === 'rate_limited') {
          setError(zh ? '尝试次数过多，请 5 分钟后再试。' : 'Too many attempts. Please try again in 5 minutes.')
        } else {
          setError(zh ? '访问密码不正确，请重试。' : 'Incorrect password. Please try again.')
        }
        setSubmitting(false)
        return
      }
      router.refresh()
    } catch {
      setError(zh ? '网络异常，请稍后重试。' : 'Network error. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-5 py-20 sm:py-28">
      <Link
        href="/news"
        className="inline-flex items-center gap-1.5 text-sm text-[var(--dim)] transition-colors hover:text-[var(--accent)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>{zh ? '返回动态专栏' : 'Back to News'}</span>
      </Link>

      <div className="mt-8 rounded-[28px] border border-[var(--line)] bg-[var(--surface)] p-8 sm:p-10">
        <div className="inline-flex size-12 items-center justify-center rounded-2xl bg-[var(--panel)] text-[var(--accent)]">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2.5 text-xs font-medium text-[var(--dim)]">
          <span className="text-[var(--accent)]">{getCategoryLabel(locale, post.category)}</span>
          <span>·</span>
          <time>{post.publishedAt}</time>
        </div>

        <h1 className="mt-2.5 text-2xl font-medium dp-display sm:text-3xl">
          {post.localizedTitles?.[locale] || post.title[lang]}
        </h1>

        <p className="mt-3 text-sm leading-relaxed text-[var(--dim)]">
          {zh
            ? '本文受密码保护，请输入访问密码解锁完整内容。'
            : 'This article is password-protected. Enter the access password to read the full content.'}
        </p>

        {post.passwordHint && (
          <p className="mt-3 rounded-xl bg-[var(--panel)] px-3.5 py-2.5 text-xs text-[var(--dim)]">
            <span className="font-medium text-[var(--ink)]">{zh ? '提示：' : 'Hint: '}</span>
            {post.passwordHint}
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-3">
          <div className="relative flex items-center">
            <input
              type={show ? 'text' : 'password'}
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={zh ? '输入访问密码' : 'Enter access password'}
              aria-label={zh ? '访问密码' : 'Access password'}
              className="min-h-[46px] w-full rounded-full border border-[var(--line)] bg-[var(--surface)] pl-4 pr-11 text-sm text-[var(--ink)] outline-none transition-colors focus:border-[var(--accent)]"
            />
            <button
              type="button"
              aria-label={show ? (zh ? '隐藏密码' : 'Hide password') : (zh ? '显示密码' : 'Show password')}
              onClick={() => setShow((v) => !v)}
              className="absolute right-2 inline-flex size-8 items-center justify-center rounded-full text-[var(--dim)] hover:text-[var(--ink)]"
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {error && (
            <p role="alert" className="text-sm text-amber-600 dark:text-amber-400">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={submitting || !password.trim()}
            className="min-h-[46px] w-full rounded-full bg-[var(--ink)] px-6 text-sm font-medium text-[var(--surface)] transition-opacity hover:opacity-85 disabled:opacity-50 sm:w-auto"
          >
            {submitting ? (zh ? '验证中...' : 'Unlocking...') : (zh ? '解锁阅读' : 'Unlock article')}
          </button>
        </form>
      </div>
    </main>
  )
}
