'use client'

import React, { useEffect, useRef } from 'react'
import { useOptions } from '@/components/site-options'
import { useSite } from '@/components/theme-provider'

type CommentSettings = {
  commentsProvider?: 'none' | 'giscus' | 'waline' | 'twikoo' | null
  giscusRepo?: string | null
  giscusRepoId?: string | null
  giscusCategory?: string | null
  giscusCategoryId?: string | null
  walineServerUrl?: string | null
  twikooEnvId?: string | null
}

export function ArticleComments({ slug }: { slug: string }) {
  const { s } = useOptions()
  const { resolvedTheme, locale } = useSite()
  const hostRef = useRef<HTMLDivElement>(null)
  const cfg = s as unknown as CommentSettings
  const provider = cfg.commentsProvider || 'none'
  const zh = locale.startsWith('zh')

  useEffect(() => {
    const container = hostRef.current
    if (!container || provider === 'none') return
    container.innerHTML = ''

    if (provider === 'giscus') {
      if (!cfg.giscusRepo || !cfg.giscusRepoId || !cfg.giscusCategoryId) return
      const script = document.createElement('script')
      script.src = 'https://giscus.app/client.js'
      script.async = true
      script.crossOrigin = 'anonymous'
      script.setAttribute('data-repo', cfg.giscusRepo)
      script.setAttribute('data-repo-id', cfg.giscusRepoId)
      if (cfg.giscusCategory) script.setAttribute('data-category', cfg.giscusCategory)
      script.setAttribute('data-category-id', cfg.giscusCategoryId)
      script.setAttribute('data-mapping', 'pathname')
      script.setAttribute('data-strict', '0')
      script.setAttribute('data-reactions-enabled', '1')
      script.setAttribute('data-emit-metadata', '0')
      script.setAttribute('data-input-position', 'top')
      script.setAttribute('data-theme', resolvedTheme === 'dark' ? 'dark_dimmed' : 'light')
      script.setAttribute('data-lang', zh ? 'zh-CN' : 'en')
      container.appendChild(script)
      return
    }

    if (provider === 'waline') {
      if (!cfg.walineServerUrl) return
      const cssId = 'dp-waline-css'
      if (!document.getElementById(cssId)) {
        const link = document.createElement('link')
        link.id = cssId
        link.rel = 'stylesheet'
        link.href = 'https://unpkg.com/@waline/client@v3/dist/waline.css'
        document.head.appendChild(link)
      }
      const mount = document.createElement('div')
      container.appendChild(mount)
      const script = document.createElement('script')
      script.type = 'module'
      script.textContent = `
        import { init } from 'https://unpkg.com/@waline/client@v3/dist/waline.js';
        init({
          el: document.querySelector('[data-waline-mount="${slug}"]'),
          serverURL: ${JSON.stringify(cfg.walineServerUrl)},
          dark: 'html[data-theme="dark"]',
          lang: ${JSON.stringify(zh ? 'zh-CN' : 'en')},
        });
      `
      mount.setAttribute('data-waline-mount', slug)
      container.appendChild(script)
      return
    }

    if (provider === 'twikoo') {
      if (!cfg.twikooEnvId) return
      const mount = document.createElement('div')
      mount.id = 'dp-twikoo-mount'
      container.appendChild(mount)
      const script = document.createElement('script')
      script.src = 'https://cdn.jsdelivr.net/npm/twikoo@1.6.41/dist/twikoo.all.min.js'
      script.async = true
      script.onload = () => {
        const twikoo = (window as unknown as { twikoo?: { init: (opts: Record<string, unknown>) => void } }).twikoo
        twikoo?.init({ envId: cfg.twikooEnvId, el: '#dp-twikoo-mount', lang: zh ? 'zh-CN' : 'en' })
      }
      container.appendChild(script)
    }
  }, [
    provider,
    slug,
    resolvedTheme,
    zh,
    cfg.giscusRepo,
    cfg.giscusRepoId,
    cfg.giscusCategory,
    cfg.giscusCategoryId,
    cfg.walineServerUrl,
    cfg.twikooEnvId,
  ])

  if (provider === 'none') return null

  return (
    <section className="mt-14 border-t border-[var(--line)] pt-10" aria-label={zh ? '评论' : 'Comments'}>
      <h2 className="mb-6 text-lg font-semibold dp-title">{zh ? '评论与讨论' : 'Comments'}</h2>
      <div ref={hostRef} />
    </section>
  )
}
