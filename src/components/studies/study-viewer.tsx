'use client'

import React, { useRef } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { ArrowDown, ArrowLeft, ArrowUpRight } from 'lucide-react'
import { useSite } from '@/components/theme-provider'
import { STUDY_UI_LABELS, type StudyData } from '@/lib/content/studies-meta'
import { ArticleSidebar, type SidebarAuthor } from '@/components/news/article-sidebar'
import { ParticleObject } from './particle-object'
import { ViewCounter } from '@/components/view-counter'

export function StudyViewer({
  study,
  authors,
  author,
}: {
  study: StudyData
  authors?: SidebarAuthor[]
  author?: string
}) {
  const { locale, t } = useSite()
  const ui = STUDY_UI_LABELS[locale]
  const summary = study.summaries[locale]
  const isZh = locale.startsWith('zh')
  const showEnReport = !isZh && Boolean(study.paperEn)
  const fullReportAnchor = showEnReport ? '#en-contents' : '#contents'
  const paperHtml = showEnReport ? study.paperEn : study.paperZh
  const contentRef = useRef<HTMLDivElement>(null)

  const localizedAnalysis =
    'localized' in study.analysis ? study.analysis.localized[locale] : null
  const tableHeaders = localizedAnalysis
    ? localizedAnalysis.headers
    : 'headers' in study.analysis
      ? study.analysis.headers
      : []
  const tableRows = localizedAnalysis
    ? localizedAnalysis.rows
    : 'rows' in study.analysis
      ? study.analysis.rows
      : []

  return (
    <main className="mx-auto grid max-w-6xl items-start gap-8 px-5 pt-12 pb-24 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-14 lg:pt-20 lg:pb-28">
      <ViewCounter kind="study" slug={study.slug} />
      <ArticleSidebar
        content={contentRef}
        slug={study.slug}
        authors={authors}
        author={author || 'Deltropy Research'}
        zh={isZh}
      />

      <article className="min-w-0 overflow-x-clip">
        <Link
          href="/experiments"
          className="inline-flex items-center gap-1.5 text-[15px] text-[var(--dim)] transition-colors hover:text-[var(--accent)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.hub}</span>
        </Link>

        <h1 className="mt-8 mb-4 text-[clamp(36px,6vw,72px)] font-medium dp-display">
          {study.titles[locale]}
        </h1>
        <small className="text-sm text-[var(--dim)]">DeltaRAG Studio · {study.code}</small>

        <ParticleObject mode={study.id} />

        <div ref={contentRef}>
          <h2 id="scope" className="mt-10 mb-5 text-2xl font-medium dp-title sm:text-3xl">
            {ui.scope}
          </h2>
          <p className="max-w-[76ch] text-lg leading-relaxed">{summary.method}</p>

          <h2 id="results" className="mt-14 mb-5 text-2xl font-medium dp-title sm:text-3xl">
            {ui.results}
          </h2>
          {study.metricsUnit && (
            <small className="mb-3 block text-sm text-[var(--dim)]">{study.metricsUnit}</small>
          )}
          <div className="space-y-2 tabular-nums">
            {study.metrics.map((m, idx) => (
              <div key={m.label} className="rounded-xl bg-[var(--panel)] p-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span>{m.label}</span>
                  <b className="font-semibold whitespace-nowrap">
                    {m.value.toLocaleString(locale, { maximumFractionDigits: 3 })}
                    {m.suffix}
                  </b>
                </div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface)]">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.75, delay: idx * 0.09, ease: [0.2, 0.7, 0.25, 1] }}
                    className="h-full origin-left rounded-full bg-[var(--accent)]"
                    style={{ width: `${Math.min(100, (100 * m.value) / (m.max || 1))}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-6 max-w-[76ch] text-lg leading-relaxed">{summary.finding}</p>

          {tableHeaders.length > 0 && (
            <div id="analysis" className="mt-14 scroll-mt-[calc(var(--header-h)+24px)]">
              <h2 className="mb-5 text-2xl font-medium dp-title sm:text-3xl">
                {localizedAnalysis ? localizedAnalysis.heading : ui.analysis}
              </h2>
              {localizedAnalysis?.note && (
                <p className="mb-6 max-w-[76ch] text-lg leading-relaxed">{localizedAnalysis.note}</p>
              )}
              <div className="dp-scroll my-5 overflow-x-auto rounded-2xl border border-[var(--line)]">
                <table className="w-full border-separate border-spacing-0 text-sm tabular-nums">
                  <thead>
                    <tr>
                      {tableHeaders.map((h, i) => (
                        <th
                          key={i}
                          className={`border-b border-[var(--line)] bg-[var(--panel)] px-4 py-3.5 font-semibold whitespace-nowrap ${
                            i === 0 ? 'sticky left-0 z-10 text-left' : 'text-right'
                          }`}
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {tableRows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-[var(--panel)]">
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`border-b border-[var(--line)] bg-[var(--surface)] px-4 py-3.5 whitespace-nowrap ${
                              cIdx === 0 ? 'sticky left-0 z-10 text-left font-medium' : 'text-right'
                            }`}
                          >
                            {String(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <h2 id="limits" className="mt-14 mb-5 text-2xl font-medium dp-title sm:text-3xl">
            {ui.limits}
          </h2>
          <p className="max-w-[76ch] text-lg leading-relaxed">{summary.limit}</p>

          <div className="my-12 flex flex-wrap items-center gap-5">
            {paperHtml && (
              <a
                href={fullReportAnchor}
                className="inline-flex items-center gap-1.5 font-medium text-[var(--accent)] hover:underline"
              >
                <span>{ui.full}</span>
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            {study.reportUrl && (
              <a
                href={study.reportUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[var(--ink)] px-6 py-2.5 text-sm font-medium text-[var(--surface)] transition-opacity hover:opacity-80"
              >
                <span>{t.report}</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            <a
              href="https://studio.deltropy.com"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm hover:underline"
            >
              <span>{t.try}</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>

          {paperHtml && (
            <div
              className="dp-paper border-t border-[var(--line)] pt-12"
              lang={showEnReport ? 'en' : 'zh-CN'}
              dangerouslySetInnerHTML={{ __html: paperHtml }}
            />
          )}
        </div>
      </article>
    </main>
  )
}
