'use client'

import React, { useEffect, useRef, useState } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Pause, Play, RotateCcw } from 'lucide-react'

interface SiteNode {
  id: string
  name: string
  domain: string
  col: number
  row: number
  scout: { tier: string; zh: string; en: string }
  track: { tier: string; zh: string; en: string; highlight?: string }
  heal: { tier: string; zh: string; en: string; highlight?: string }
}

const SITES: SiteNode[] = [
  {
    id: 'github',
    name: 'GitHub',
    domain: 'api.github.com',
    col: 0,
    row: 0,
    scout: { tier: 'L0a', zh: '发现公开 Releases 与仓库变更接口', en: 'Found public Releases & repo API' },
    track: { tier: '304 · $0', zh: 'ETag 命中 304，零流量跳过', en: 'ETag 304 cache hit, skipped at $0', highlight: '304 · $0' },
    heal: { tier: 'L0a', zh: '健康正常，维持静态接口轮询', en: 'Healthy, stays on lightweight REST' },
  },
  {
    id: 'arxiv',
    name: 'arXiv',
    domain: 'export.arxiv.org',
    col: 1,
    row: 0,
    scout: { tier: 'L0a', zh: '定位 Atom 订阅源与学科分类流', en: 'Located Atom feed & category stream' },
    track: { tier: 'L0a · $0', zh: '新增 4 篇预印本，已写入 V2 流', en: '4 new preprints appended to V2 stream', highlight: '+4' },
    heal: { tier: 'L0a', zh: '节奏符合 90 天中位间隔，无异常', en: 'Within 90-day cadence, no drift' },
  },
  {
    id: 'scholar',
    name: 'Scholar',
    domain: 'scholar.google.com',
    col: 2,
    row: 0,
    scout: { tier: 'L1', zh: '发现评测基准与论文引用线索', en: 'Mapped benchmark & citation leads' },
    track: { tier: 'L0b · $0', zh: '两跳共键关联新模型评测指标', en: '2-hop shared-key benchmark check', highlight: '2-hop' },
    heal: { tier: 'L0b', zh: 'JA4 TLS 拟真稳定返回，无需浏览器', en: 'JA4 TLS impersonation stays green' },
  },
  {
    id: 'x',
    name: 'X',
    domain: 'x.com',
    col: 3,
    row: 0,
    scout: { tier: 'L1', zh: '追踪官方账号发布与下线公告', en: 'Scouted official release & sunset posts' },
    track: { tier: 'L1', zh: '捕获 1 条接口变更公告，原文校验通过', en: '1 API change grounded verbatim', highlight: 'verbatim' },
    heal: { tier: 'L1', zh: '5xx 熔断保护正常，来源去重生效', en: '5xx breaker & source dedup active' },
  },
  {
    id: 'hn',
    name: 'Hacker News',
    domain: 'news.ycombinator.com',
    col: 0,
    row: 1,
    scout: { tier: 'L0a', zh: '直连 Firebase 公开 JSON 端点', en: 'Bound direct public JSON endpoint' },
    track: { tier: 'L0a · $0', zh: '半衰期热度聚合，剔除重复转载', en: 'Half-life ranked, reprints deduped', highlight: '$0' },
    heal: { tier: 'L0a', zh: '接口稳定，零错误计数', en: 'Zero consecutive failures' },
  },
  {
    id: 'reddit',
    name: 'Reddit',
    domain: 'reddit.com',
    col: 1,
    row: 1,
    scout: { tier: 'L0b', zh: '识别开发者讨论与限流实测反馈', en: 'Collected rate-limit & latency reports' },
    track: { tier: 'L0b · $0', zh: '去噪哈希过滤点赞数抖动，无误触发', en: 'Noise-masked hash ignored vote churn', highlight: 'no-noise' },
    heal: { tier: 'L0b', zh: '独立作者权重拆分完成', en: 'Per-author weighting preserved' },
  },
  {
    id: 'wiki',
    name: 'Wikipedia',
    domain: 'en.wikipedia.org',
    col: 2,
    row: 1,
    scout: { tier: 'L0a', zh: '锁定标准协议与架构术语参考页', en: 'Indexed protocol & spec reference pages' },
    track: { tier: '304 · $0', zh: '版本未变，仅记录轻量运行回执', en: 'Unchanged, logged lightweight receipt', highlight: 'receipt' },
    heal: { tier: 'L0a', zh: '内容寻址原件 SHA-256 校验一致', en: 'Artifact SHA-256 verified' },
  },
  {
    id: 'registry',
    name: 'EU Registry',
    domain: 'medreg-eu.example',
    col: 3,
    row: 1,
    scout: { tier: 'L2', zh: '识别欧盟医保目录与 MDR 指南附表', en: 'Found EU reimbursement & MDR annex' },
    track: { tier: 'Diff', zh: '报销上限由 €220 上调至 €265 / 周期', en: 'Reimbursement cap revised €220 → €265', highlight: '€265' },
    heal: { tier: 'HEAL → L0b', zh: '检测 200 空壳，脱离重放降维至 L0b', en: '200-empty healed & downgraded to L0b', highlight: 'TOPIC_HEAL' },
  },
]

function SiteLogo({ id }: { id: string }) {
  switch (id) {
    case 'github':
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true">
          <path d="M12 .5a12 12 0 0 0-3.79 23.39c.6.11.82-.26.82-.58v-2.03c-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.75.08-.73.08-.73 1.2.09 1.84 1.24 1.84 1.24 1.07 1.83 2.81 1.3 3.49 1 .11-.78.42-1.3.76-1.6-2.66-.3-5.47-1.33-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.12-3.17 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6.02 0c2.29-1.55 3.3-1.23 3.3-1.23.66 1.65.25 2.87.12 3.17.77.84 1.24 1.91 1.24 3.22 0 4.61-2.81 5.62-5.49 5.92.43.37.82 1.1.82 2.22v3.29c0 .32.22.7.83.58A12 12 0 0 0 12 .5Z" />
        </svg>
      )
    case 'arxiv':
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 4.5 19 19.5" />
          <path d="M19 4.5 5 19.5" />
          <path d="M9.5 4.5 19 14" opacity="0.45" />
          <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'scholar':
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6 fill-current" aria-hidden="true">
          <path d="M12 3 1.5 9.2 12 15.4l8.6-5.1v6.2h1.9V9.2L12 3Zm-6.4 9.9v4.2c0 2 3 3.7 6.4 3.7s6.4-1.7 6.4-3.7v-4.2L12 16.8l-6.4-3.9Z" />
        </svg>
      )
    case 'x':
      return (
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
        </svg>
      )
    case 'hn':
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
          <rect x="2.5" y="2.5" width="19" height="19" rx="4" fill="none" stroke="currentColor" strokeWidth="1.8" />
          <path d="M8 7.5 12 13l4-5.5M12 13v4.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )
    case 'reddit':
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="14" r="6.2" />
          <path d="M12 7.8 13.5 4l3.5.8" />
          <circle cx="18.3" cy="5.1" r="1.2" fill="currentColor" stroke="none" />
          <circle cx="9.6" cy="13.5" r="1.1" fill="currentColor" stroke="none" />
          <circle cx="14.4" cy="13.5" r="1.1" fill="currentColor" stroke="none" />
          <path d="M9.4 16.5c1.5 1.1 3.7 1.1 5.2 0" />
        </svg>
      )
    case 'wiki':
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3.5 6.5 7.4 18l3.6-9 3.6 9 3.9-11.5" />
          <path d="M2.5 6.5h3M18.5 6.5h3" opacity="0.6" />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 10h18M5 10V7.5L12 4l7 3.5V10M6 10v8M10 10v8M14 10v8M18 10v8M3 18h18" />
        </svg>
      )
  }
}

const MODES = [
  {
    id: 'scout' as const,
    label: { zh: '侦察信源', en: 'Scout' },
    caption: {
      zh: 'ProjectArchitect 扫过公开库、学术站与官方注册表，将可用入口收敛为独立主题。',
      en: 'ProjectArchitect sweeps registries, papers, and live feeds to lock onto reliable primary sources.',
    },
  },
  {
    id: 'track' as const,
    label: { zh: '定时追踪', en: 'Track' },
    caption: {
      zh: '快环按计划静默巡检已验证脚本：未变来源 304 跳过，实质变化写入可溯源 V2 事件流。',
      en: 'The fast loop runs verified scripts on schedule—skipping unchanged pages with 304 and logging real diffs.',
    },
  },
  {
    id: 'heal' as const,
    label: { zh: '改版自愈', en: 'Heal' },
    caption: {
      zh: '当某个页面改版返回 200 空壳时，健康监控精准派发 TOPIC_HEAL，脱离重放通过后自动修复。',
      en: 'When a redesign returns an empty 200 shell, health triage dispatches TOPIC_HEAL and verifies the fix by replay.',
    },
  },
]

export function ArgusScanDemo({ zh }: { zh: boolean }) {
  const [modeIdx, setModeIdx] = useState(0)
  const [activeIdx, setActiveIdx] = useState(0)
  const [autoPlay, setAutoPlay] = useState(true)
  const [inView, setInView] = useState(false)
  const containerRef = useRef<HTMLElement>(null)
  const reduced = useReducedMotion()

  const lang = zh ? 'zh' : 'en'
  const mode = MODES[modeIdx]
  const site = SITES[activeIdx]
  const detail = site[mode.id]

  useEffect(() => {
    const el = containerRef.current
    if (!el || !('IntersectionObserver' in window)) {
      setInView(true)
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting && entry.intersectionRatio >= 0.25),
      { threshold: [0, 0.25] },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (!autoPlay || !inView || reduced) return
    const timer = window.setTimeout(() => {
      setActiveIdx((prev) => (prev + 1) % SITES.length)
    }, 1500)
    return () => window.clearTimeout(timer)
  }, [autoPlay, inView, activeIdx, reduced])

  // Cursor glides cleanly to the center-right of the active tile inside the 4x2 (or 2x4 on mobile) grid.
  const desktopX = `${site.col * 25 + 14.5}%`
  const desktopY = `${site.row * 50 + 31}%`

  const handleModeClick = (idx: number) => {
    setModeIdx(idx)
    if (idx === 2) setActiveIdx(7) // jump straight to the redesigned Gov/Uni source in Heal mode
  }

  return (
    <section
      id="scan"
      data-product="argus"
      className="mx-auto w-[min(90%,760px)] border-b border-[var(--line)] py-16 sm:py-24"
    >
      <small className="text-sm text-[var(--dim)]">
        01 &nbsp; / &nbsp; {zh ? '工作原理' : 'How it works'}
      </small>
      <h2 className="mt-5 text-[clamp(34px,5vw,66px)] font-medium dp-display">
        {zh ? '一个光标扫过全网，把变化留成证据。' : 'Sweep the web. Keep every change verifiable.'}
      </h2>

      <article
        ref={containerRef}
        className="mt-10 overflow-hidden rounded-3xl p-5 sm:p-9"
        style={{ background: 'linear-gradient(130deg, var(--panel), var(--end))' }}
      >
        <small className="text-[13px] text-[var(--dim)]">
          {zh ? '交互演示 · 点击任意网站图标或切换阶段' : 'Interactive sweep · click any source logo or switch phase'}
        </small>

        {/* Stage Switcher + Play/Pause Control (matching ContractDemo) */}
        <div className="mt-3 mb-7 flex items-center gap-3">
          <div className="grid flex-1 grid-cols-3 gap-2">
            {MODES.map((m, i) => {
              const pressed = i === modeIdx
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => handleModeClick(i)}
                  className={`min-h-[44px] cursor-pointer rounded-full px-3 py-2 text-sm font-medium transition-all ${
                    pressed
                      ? 'bg-[var(--ink)] text-[var(--surface)]'
                      : 'bg-[var(--surface)] text-[var(--ink)] hover:opacity-80'
                  }`}
                >
                  {m.label[lang]}
                </button>
              )
            })}
          </div>
          <button
            type="button"
            onClick={() => setAutoPlay((p) => !p)}
            aria-label={autoPlay ? (zh ? '暂停扫描' : 'Pause sweep') : (zh ? '继续扫描' : 'Resume sweep')}
            title={autoPlay ? (zh ? '暂停扫描' : 'Pause sweep') : (zh ? '继续扫描' : 'Resume sweep')}
            className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-full border border-[var(--dim)] text-[var(--ink)] transition-opacity hover:opacity-75"
          >
            {autoPlay ? (
              <Pause className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Iconic Web-Logo Field with Smooth Gliding Cursor */}
        <div className="dp-stage relative rounded-2xl border border-[var(--line)] bg-[var(--surface)]/85 p-3 backdrop-blur-sm sm:p-5">
          <div className="relative grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
            {SITES.map((item, idx) => {
              const isActive = idx === activeIdx
              const isScanned = idx < activeIdx
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setAutoPlay(false)
                    setActiveIdx(idx)
                  }}
                  className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-2xl border px-3 py-5 text-center transition-all duration-300 ${
                    isActive
                      ? 'border-[var(--accent)] bg-[var(--panel)] shadow-[0_12px_32px_-12px_rgba(37,99,235,0.28)]'
                      : 'border-[var(--line)] bg-[var(--surface)] opacity-75 hover:opacity-100'
                  }`}
                >
                  {/* Subtle scan completion dot */}
                  <span
                    aria-hidden="true"
                    className={`absolute top-2.5 right-2.5 h-1.5 w-1.5 rounded-full transition-colors ${
                      isActive
                        ? 'bg-[var(--accent)]'
                        : isScanned
                          ? 'bg-emerald-500/80'
                          : 'bg-[var(--line)]'
                    }`}
                  />
                  <div
                    className={`transition-transform duration-300 ${
                      isActive ? 'scale-110 text-[var(--accent)]' : 'text-[var(--ink)]'
                    }`}
                  >
                    <SiteLogo id={item.id} />
                  </div>
                  <span className="mt-2.5 text-xs font-medium text-[var(--ink)]">{item.name}</span>
                  <span className="mt-0.5 font-mono text-[10px] text-[var(--dim)]">
                    {item[mode.id].tier}
                  </span>
                </button>
              )
            })}

            {/* Gliding Precision Research Cursor (visible on sm+ 4x2 grid) */}
            {!reduced && (
              <motion.div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 z-20 hidden sm:block"
                animate={{ left: desktopX, top: desktopY }}
                transition={{ type: 'spring', stiffness: 210, damping: 24, mass: 0.7 }}
              >
                {/* Expanding sonar ring around cursor tip */}
                <motion.span
                  key={`${mode.id}-${activeIdx}`}
                  initial={{ scale: 0.4, opacity: 0.75 }}
                  animate={{ scale: 2.3, opacity: 0 }}
                  transition={{ duration: 0.85, ease: 'easeOut' }}
                  className="absolute -top-3 -left-3 h-7 w-7 rounded-full border border-[var(--accent)]"
                />
                {/* Crisp macOS-style pointer SVG */}
                <svg
                  viewBox="0 0 24 24"
                  className="h-6 w-6 drop-shadow-[0_4px_10px_rgba(15,23,42,0.35)]"
                >
                  <path
                    d="M4.5 2.5 19 12.2l-6.4 1.3-2.9 6.2L4.5 2.5Z"
                    fill="var(--ink)"
                    stroke="var(--surface)"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
              </motion.div>
            )}
          </div>
        </div>

        {/* Live Observation Readout */}
        <div
          aria-live="polite"
          className="mt-5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] px-5 py-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--dim)]">
            <span className="font-mono">
              {site.name} · {site.domain}
            </span>
            <span className="font-mono text-[var(--accent)]">{detail.tier}</span>
          </div>
          <p className="mt-2 text-[15.5px] leading-relaxed text-[var(--ink)]">
            {'highlight' in detail && detail.highlight ? (
              <>
                <span className="dp-ink mr-2 font-mono text-[13px] font-medium">
                  {detail.highlight}
                </span>
                {detail[lang]}
              </>
            ) : (
              detail[lang]
            )}
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-3 text-xs text-[var(--dim)]">
            <span>{mode.caption[lang]}</span>
            <button
              type="button"
              onClick={() => handleModeClick((modeIdx + 1) % MODES.length)}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 font-medium text-[var(--accent)] hover:underline"
            >
              {modeIdx === MODES.length - 1 ? (
                <>
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{zh ? '重新查看' : 'Start over'}</span>
                </>
              ) : (
                <span>{zh ? '下一阶段 →' : 'Next phase →'}</span>
              )}
            </button>
          </div>
        </div>
      </article>
    </section>
  )
}
