'use client'

import React, { useState } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { useSite } from '@/components/theme-provider'
import { ChangelogView } from '@/components/changelog-view'
import type { ChangelogEntry } from '@/lib/changelog-parser'

export interface ChangelogProductView {
  id: string
  name: string
  commits: boolean
  entries: ChangelogEntry[]
  sourceUrl: string
  linkBase: string
  repositoryUrl: string
}

export function ChangelogBrowser({
  products,
  initialId,
}: {
  products: ChangelogProductView[]
  initialId: string
}) {
  const { locale } = useSite()
  const zh = locale.startsWith('zh')
  const [selectedId, setSelectedId] = useState(initialId)
  const current = products.find((product) => product.id === selectedId) ?? products[0]

  function select(id: string) {
    setSelectedId(id)
    const url = new URL(window.location.href)
    url.searchParams.set('product', id)
    window.history.replaceState(null, '', url)
  }

  return (
    <>
      <div
        role="group"
        aria-label={zh ? '选择产品' : 'Choose a product'}
        className="mt-8 flex flex-wrap gap-2"
      >
        {products.map((product) => {
          const selected = product.id === current.id
          return (
            <button
              key={product.id}
              type="button"
              aria-pressed={selected}
              onClick={() => select(product.id)}
              className={
                'rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ' +
                (selected
                  ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--surface)]'
                  : 'border-[var(--line)] text-[var(--dim)] hover:bg-[var(--panel)] hover:text-[var(--ink)]')
              }
            >
              {product.name}
            </button>
          )
        })}
      </div>
      <div className="mt-6 mb-10 flex flex-wrap items-center gap-6 text-sm text-[var(--dim)]">
        <a
          href={current.repositoryUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[var(--ink)] hover:text-[var(--accent)] hover:underline"
        >
          <span>GitHub · {current.commits ? (zh ? '提交记录' : 'Commits') : 'CHANGELOG.md'}</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
        <a href="/rss.xml" className="text-[var(--accent)] hover:underline">
          RSS Feed
        </a>
      </div>
      <ChangelogView
        key={current.id}
        commits={current.commits}
        initialEntries={current.entries}
        sourceUrl={current.sourceUrl}
        linkBase={current.linkBase}
      />
    </>
  )
}
