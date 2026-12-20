'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { ArrowDown, ArrowLeft, ArrowUpRight, List } from 'lucide-react'
import { useSite } from '@/components/theme-provider'
import { STUDY_UI_LABELS, type StudyData } from '@/lib/content/studies-meta'
import { ParticleObject } from './particle-object'

export function StudyViewer({ study }: { study: StudyData }) {
  const { locale, t } = useSite()
  const ui = STUDY_UI_LABELS[locale]
  const summary = study.summaries[locale]
  const isZh = locale.startsWith('zh')
  const showEnReport = !isZh && Boolean(study.paperEn)
  const fullReportAnchor = showEnReport ? '#en-contents' : '#contents'
  const paperHtml = showEnReport ? study.paperEn : study.paperZh

  const [tocOpen, setTocOpen] = useState(false)
  const [activeId, setActiveId] = useState('scope')

  const tocItems = [
    { id: 'scope', label: ui.scope, href: '#scope' },
    { id: 'results', label: ui.results, href: '#results' },
    { id: 'analysis', label: ui.analysis, href: '#analysis' },
    { id: 'limits', label: ui.limits, href: '#limits' },
    { id: showEnReport ? 'en-contents' : 'contents', label: ui.full, href: fullReportAnchor },
  ]

  useEffect(() => {
    const onScroll = () => {
      const threshold = Math.max(140, window.innerHeight * 0.28)
      let current = 'scope'
      for (const item of tocItems) {
        const el = document.getElementById(item.id)
        if (el && el.getBoundingClientRect().top <= threshold) {
          current = item.id
        }
      }
      setActiveId(current)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [showEnReport])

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
    <div className="relative">
      {/* Desktop Sticky TOC */}
      <aside
        aria-label={ui.contents}
        className="fixed top-1/2 left-[3vw] z-10 hidden max-h-[calc(100vh-180px)] w-[176px] -translate-y-1/2 overflow-y-auto text-sm text-[var(--dim)] xl:grid"
      >
        <strong className="pb-3.5 pl-3.5 font-semibold text-[var(--ink)]">{ui.contents}</strong>
        {tocItems.map((item) => {
          const active = activeId === item.id
          return (
            <a
              key={item.id}
              href={item.href}
              aria-current={active ? 'location' : undefined}
              className={`border-l-2 py-2 pl-3 transition-colors ${
                active
                  ? 'border-[var(--accent)] text-[var(--accent)]'
                  : 'border-[var(--line)] hover:border-[var(--accent)] hover:text-[var(--accent)]'
              }`}
            >
              {item.label}
            </a>
          )
        })}
      </aside>

      {/* Mobile Floating TOC */}
      <button
        type="button"
        onClick={() => setTocOpen((v) => !v)}
        aria-expanded={tocOpen}
        aria-label={ui.contents}
        className="fixed right-3 bottom-4 z-20 grid h-11 w-11 place-items-center rounded-2xl border border-[var(--line)] bg-[var(--surface)]/90 shadow-lg backdrop-blur-md xl:hidden"
      >
        <List className="h-5 w-5" aria-hidden="true" />
      </button>
      {tocOpen && (
        <nav
          aria-label={ui.contents}
          className="fixed right-3 bottom-16 z-20 grid w-[min(260px,90vw)] rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 text-sm shadow-xl xl:hidden"
        >
          <strong className="pb-2 font-semibold text-[var(--ink)]">{ui.contents}</strong>
          {tocItems.map((item) => (
            <a
              key={item.id}
              href={item.href}
              onClick={() => setTocOpen(false)}
              className="border-l-2 border-[var(--line)] py-2 pl-3 text-[var(--dim)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {item.label}
            </a>
          ))}
        </nav>
      )}

      <main className="mx-auto w-[min(90%,920px)] py-10 sm:py-16 xl:w-[min(920px,calc(94vw-396px))]">
        <Link
          href="/experiments"
          className="inline-flex items-center gap-1.5 text-[15px] text-[var(--dim)] transition-colors hover:text-[var(--accent)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{t.hub}</span>
        </Link>

        <h1 className="mt-8 mb-4 text-[clamp(36px,6vw,78px)] font-medium dp-display">
          {study.titles[locale]}
        </h1>
        <small className="text-sm text-[var(--dim)]">DeltaRAG Studio · {study.code}</small>

        <ParticleObject mode={study.id} />

        <h3 id="scope" className="mt-10 mb-5 text-2xl font-medium dp-title sm:text-3xl">
          {ui.scope}
        </h3>
        <p className="max-w-[76ch] text-lg leading-relaxed">{summary.method}</p>

        <h3 id="results" className="mt-14 mb-5 text-2xl font-medium dp-title sm:text-3xl">
          {ui.results}
        </h3>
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
                  style={{ width: `${Math.min(100, (100 * m.value) / m.max)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
        <p className="mt-6 max-w-[76ch] text-lg leading-relaxed">{summary.finding}</p>

        <div id="analysis" className="mt-14 scroll-mt-[calc(var(--header-h)+24px)]">
          <h3 className="mb-5 text-2xl font-medium dp-title sm:text-3xl">
            {localizedAnalysis ? localizedAnalysis.heading : ui.analysis}
          </h3>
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

        <h3 id="limits" className="mt-14 mb-5 text-2xl font-medium dp-title sm:text-3xl">
          {ui.limits}
        </h3>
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
      </main>
    </div>
  )
}
