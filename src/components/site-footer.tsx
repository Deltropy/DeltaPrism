'use client'

import { useOptions } from '@/components/site-options'
import { BrandMark } from './brand-mark'
import React from 'react'
import { ArticleLink as Link } from '@/components/news/article-link'
import { ArrowUp, ArrowUpRight } from 'lucide-react'
import { SITE_CONFIG } from '@/config/site'
import { APP_VERSION } from '@/config/version'
import { useSite } from './theme-provider'

export function SiteFooter() {
  const { locale, t } = useSite()
  const { s, groups, copy } = useOptions()
  const isZh = locale.startsWith('zh')
  const powered = s.powered?.trim()
  const defaultPowered = `Powered by ${SITE_CONFIG.platform}`

  return (
    <footer className="site-footer border-t border-[var(--line)] bg-[var(--surface)]">
      <div className="mx-auto max-w-[1360px] px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none lg:gap-6">
          {/* Brand column */}
          <div className="col-span-full lg:col-span-1">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <BrandMark size={28} decorative />
              <span className="dp-wordmark">{s.organization || SITE_CONFIG.organization}</span>
            </Link>
            <p className="mt-3 text-xs leading-relaxed text-[var(--dim)]">
              {copy("footer") || (isZh
                ? '面向演进式知识的开放研究与开源工程基础设施。'
                : 'Open research and self-hostable infrastructure for evolving knowledge.')}
            </p>
          </div>

          {s.showFooterNav !== false && groups.map((group) => (
            <div key={group.id}>
              <h3 className="dp-kicker text-[var(--dim)]">{group.label[locale]}</h3>
              <ul className="mt-4 space-y-2.5 text-sm">
                {group.items.map((item) => {
                  const title = isZh ? item.label.zh : item.label.en
                  if (item.external) {
                    return (
                      <li key={item.href + title}>
                        <a
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--ink)]/85 transition-colors hover:text-[var(--accent)]"
                        >
                          <span>{title}</span>
                          <ArrowUpRight className="h-3 w-3 opacity-60" aria-hidden="true" />
                        </a>
                      </li>
                    )
                  }
                  return (
                    <li key={item.href + title}>
                      <Link prefetch={false}
                        href={item.href}
                        className="text-[var(--ink)]/85 transition-colors hover:text-[var(--accent)]"
                      >
                        {title}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--line)] pt-6 text-xs text-[var(--dim)]">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span>{s.copyright || `© 2026 ${s.organization || SITE_CONFIG.organization}`}</span>
            {!powered || powered === defaultPowered ? (
              <span>
                Powered by{' '}
                <a
                  href={SITE_CONFIG.githubRepo}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--accent)] underline underline-offset-2 transition-opacity hover:opacity-80"
                >
                  {SITE_CONFIG.platform} v{APP_VERSION}
                </a>
              </span>
            ) : (
              <span>{powered}</span>
            )}
            <a href={`mailto:${s.email || SITE_CONFIG.email}`} className="hover:text-[var(--accent)]">
              {s.email || SITE_CONFIG.email}
            </a>
          </div>
          <a
            href="#top"
            className="group inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[var(--line)] px-3.5 py-1 text-xs text-[var(--ink)] transition-colors hover:bg-[var(--panel)]"
          >
            <span>{t.top}</span>
            <ArrowUp
              className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5"
              aria-hidden="true"
            />
          </a>
        </div>
      </div>
    </footer>
  )
}
