'use client'

import Link, { useLinkStatus } from 'next/link'
import { useRouter } from 'next/navigation'
import { createPortal } from 'react-dom'
import { useState, useTransition, type ComponentProps } from 'react'
import { consoleHref, isAdminLink } from '@/lib/admin-links'
import { NewsSkeleton } from '../pending'

export function isArticle(href: string) {
  return /^\/news\/(?!(?:archive|tag|series)(?:[/?#]|$))[^/?#]+\/?(?:[?#].*)?$/.test(href)
}

function overlay() {
  return createPortal(
    <div data-article-pending className="fixed inset-0 z-[29] overflow-hidden bg-[var(--surface)] pt-[var(--header-h)]">
      <NewsSkeleton article />
    </div>, document.body,
  )
}

function ArticlePending() {
  return useLinkStatus().pending ? overlay() : null
}

// Search and canvas actions have no Link context.
export function useArticleNavigation() {
  const router = useRouter()
  const [pending, start] = useTransition()
  function navigate(href: string) {
    if (isArticle(href)) start(() => router.push(href))
    else router.push(href)
  }
  return { navigate, indicator: pending ? overlay() : null }
}

export function ArticleLink({ children, onMouseEnter, onFocus, ...props }: ComponentProps<typeof Link>) {
  const [intent, setIntent] = useState(false)
  if (typeof props.href !== 'string' || !isArticle(props.href)) {
    const admin = typeof props.href === 'string' && isAdminLink(props.href)
    return <Link {...props} href={typeof props.href === 'string' ? consoleHref(props.href) : props.href} prefetch={admin ? false : props.prefetch} onMouseEnter={onMouseEnter} onFocus={onFocus}>{children}</Link>
  }
  return <Link {...props} prefetch={props.prefetch ?? intent}
    onMouseEnter={event => { setIntent(true); onMouseEnter?.(event) }}
    onFocus={event => { setIntent(true); onFocus?.(event) }}>
    {children}
    <ArticlePending />
  </Link>
}
