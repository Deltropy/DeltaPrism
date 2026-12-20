'use client'

import { useEffect } from 'react'
import { useOptions } from './site-options'

export function ViewCounter({ kind, slug }: { kind: 'post' | 'study'; slug: string }) {
  const { s } = useOptions()
  const enabled = Boolean((s as Record<string, unknown>).enableViewCounts)

  useEffect(() => {
    if (!enabled || !slug) return
    const controller = new AbortController()
    fetch('/api/views', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind, slug }),
      keepalive: true,
      signal: controller.signal,
    }).catch(() => {})
    return () => controller.abort()
  }, [enabled, kind, slug])

  return null
}
