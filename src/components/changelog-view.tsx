'use client'

import React, { useEffect, useState } from 'react'
import { parseArgusCommits } from '@/lib/argus-changelog'
import { useSite } from '@/components/theme-provider'
import { parseChangelogMarkdown, type ChangelogEntry } from '@/lib/changelog-parser'

const LOG_URL = 'https://raw.githubusercontent.com/Deltropy/DeltaRAG-Studio/main/CHANGELOG.md'

const LOG_LABELS = {
  en: { latest: 'Latest', pending: 'Unreleased', saved: 'Saved copy · GitHub unavailable' },
  'zh-CN': { latest: '最新版', pending: '未发布', saved: '暂时无法访问 GitHub，正在显示本地快照' },
  'zh-TW': { latest: '最新版', pending: '尚未發布', saved: '暫時無法連線至 GitHub，顯示本機快照' },
  ja: { latest: '最新版', pending: '未リリース', saved: 'GitHub に接続できないため保存版を表示中' },
  de: { latest: 'Aktuell', pending: 'Unveröffentlicht', saved: 'GitHub nicht erreichbar · lokale Kopie' },
  fr: { latest: 'Dernière version', pending: 'À venir', saved: 'GitHub indisponible · copie locale' },
  es: { latest: 'Última versión', pending: 'Sin publicar', saved: 'GitHub no disponible · copia local' },
} as const

export function ChangelogView({
  initialEntries,
  latestOnly = false,
  commits = false,
  sourceUrl = LOG_URL,
  linkBase,
}: {
  initialEntries: ChangelogEntry[]
  latestOnly?: boolean
  commits?: boolean
  sourceUrl?: string
  linkBase?: string
}) {
  const { locale } = useSite()
  const [entries, setEntries] = useState<ChangelogEntry[]>(initialEntries)
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 8000)
    fetch(sourceUrl, { cache: 'no-cache', signal: controller.signal })
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status))
        return commits ? res.json() : res.text()
      })
      .then((md) => {
        const parsed = commits ? parseArgusCommits(md) : parseChangelogMarkdown(md, linkBase)
        if (commits ? parsed.length > 0 : parsed.some((e) => e.released)) {
          setEntries(parsed)
          setOffline(false)
        } else setOffline(true)
      })
      .catch(() => setOffline(true))
      .finally(() => window.clearTimeout(timer))

    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [sourceUrl, linkBase, commits])

  const labels = LOG_LABELS[locale]
  const latest = entries.find((e) => e.released) ?? entries[0]
  const visible = latestOnly ? (latest ? [latest] : []) : entries

  return (
    <div>
      {offline && (
        <p role="status" className="mb-4 text-xs text-[var(--dim)]">
          {labels.saved}
        </p>
      )}
      <div className="dp-changelog">
        {visible.map((entry) => {
          const isLatest = entry === latest
          const dateText = entry.date
            ? new Date(`${entry.date}T00:00:00Z`).toLocaleDateString(locale, {
                dateStyle: 'medium',
                timeZone: 'UTC',
              })
            : ''
          return (
            <details
              key={entry.id}
              id={entry.id}
              open={isLatest}
              className="border-t border-[var(--line)]"
            >
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 py-5">
                <strong className="text-xl font-medium sm:text-2xl">
                  {entry.released ? entry.id : labels.pending}
                </strong>
                {isLatest && entry.released && (
                  <span className="rounded-full bg-[var(--panel)] px-2.5 py-1 text-xs font-medium text-[var(--accent)]">
                    {labels.latest}
                  </span>
                )}
                {dateText && (
                  <time className="ml-auto text-sm text-[var(--dim)]">{dateText}</time>
                )}
              </summary>
              <div
                lang="en"
                className="dp-paper pb-6 text-[15.5px]"
                dangerouslySetInnerHTML={{ __html: entry.bodyHtml }}
              />
            </details>
          )
        })}
      </div>
    </div>
  )
}
