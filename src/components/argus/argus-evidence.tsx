'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { motion } from 'motion/react'
import { ArgusScrollStage } from './argus-scroll-stage'

const TIERS = [
  {
    code: 'L0a',
    stack: 'httpx · RSS · Next.js RSC',
    cost: { zh: '免费 · 首选', en: 'Free · Default' },
    bar: 18,
    dim: false,
  },
  {
    code: 'L0b',
    stack: 'curl_cffi · Chrome/Safari JA4',
    cost: { zh: '免费 · TLS 拟真', en: 'Free · JA4 TLS' },
    bar: 34,
    dim: false,
  },
  {
    code: 'L1',
    stack: 'SearchRouter · Tavily / Exa / AIHOT / X',
    cost: { zh: '低成本 · 找线索', en: 'Low · Discovery' },
    bar: 52,
    dim: true,
  },
  {
    code: 'L2',
    stack: 'Firecrawl ↔ Jina (EMA Failover)',
    cost: { zh: '中成本 · SPA 渲染', en: 'Med · SPA Render' },
    bar: 76,
    dim: true,
  },
  {
    code: 'L3',
    stack: 'Patchright CDP · XHR Sniff → Downgrade',
    cost: { zh: '按需 · 降维回 L0b', en: 'On-demand → L0b' },
    bar: 100,
    dim: true,
  },
] as const

type StateKey = 'present' | 'explicit_false' | 'not_provided' | 'http404'

const FIELD_STATES: Record<
  StateKey,
  {
    label: string
    field: string
    value: string
    zh: string
    en: string
  }
> = {
  present: {
    label: 'present',
    field: 'reimbursement_cap_eur',
    value: '€265 / cycle',
    zh: '精确绑定内容寻址原件字符区间 [24:77]，并校验逐字连续子串，不允许摘要冒充原文。',
    en: 'Bound to raw artifact byte span [24:77] with exact contiguous substring verification.',
  },
  explicit_false: {
    label: 'explicit_false',
    field: 'pediatric_covered',
    value: 'false',
    zh: '原文明确说明不包含儿科适应症，独立标记为 explicit_false，不与漏抓或未提及混淆。',
    en: 'The source explicitly excludes pediatric coverage—separated cleanly from missing data.',
  },
  not_provided: {
    label: 'not_provided',
    field: 'reassessment_date',
    value: 'null',
    zh: '公告未写明复评日期时如实记录 not_provided，不猜测也不沿用旧值。',
    en: 'Omitted fields stay not_provided—never guessed or silently carried over.',
  },
  http404: {
    label: '404 / failed',
    field: 'observation_status',
    value: 'No deletion',
    zh: '遇到 404 或列表缺项绝不伪造世界事实删除；如实交付观测状态，交由下游 DeltaWorld 裁决。',
    en: 'HTTP 404 or missing items never fabricate a world deletion—downstream DeltaWorld arbitrates.',
  },
}

export function ArgusEvidence({ zh }: { zh: boolean }) {
  const [stateKey, setStateKey] = useState<StateKey>('present')
  const lang = zh ? 'zh' : 'en'
  const activeField = FIELD_STATES[stateKey]

  const pillars = [
    {
      title: zh ? '快慢双环物理隔离' : 'Fast and slow loops stay separate',
      body: zh
        ? 'engine/ 对 Agent 严格只读，workspace/ 由 Git 版本化管理。日常采集运行在剥离宿主机密钥与内网访问的子进程沙盒中。'
        : 'engine/ is read-only to agents and workspace/ is Git-versioned. Routine fetches run inside secret-free subprocesses with AST and per-hop SSRF guards.',
    },
    {
      title: zh ? '按需升级，脱离重放降维' : 'Escalate carefully, downgrade by replay',
      body: zh
        ? '遇到 CAPTCHA 或登录墙时主动跳过 L2 节省额度；L3 捕获 XHR 后必须脱离浏览器独立重放通过才允许降维提交，否则记录 30 天冷却期。'
        : 'CAPTCHA and login walls skip L2 to save credits. XHR scripts captured in L3 downgrade to L0b only after passing cookie-free Detached Replay.',
    },
    {
      title: zh ? '事务出箱与原件溯源' : 'Transactional outbox & raw provenance',
      body: zh
        ? '快照索引与待投递事件在同一 SQLite WAL 事务内原子提交，支持 A→B→A 三版本链、崩溃恢复与内容寻址原件离线核验。'
        : 'snapshot_index and stream_outbox commit atomically in one SQLite WAL transaction, preserving A→B→A chains and offline-verifiable raw artifacts.',
    },
    {
      title: zh ? '90 天节奏监控与反向补采' : '90-day cadence & targeted backfill',
      body: zh
        ? '按每个来源自身过去 90 天中位更新间隔识别异常静默，并接受下游 DeltaWorld 与决策层的预算封顶缺口补采工单。'
        : 'Silence detection adapts to each source’s own 90-day median cadence, while GapGovernanceGuard meters DeltaWorld and VoI backfill tickets.',
    },
  ]

  return (
    <>
      <section
        id="architecture"
        className="mx-auto w-[min(90%,760px)] border-b border-[var(--line)] py-16 sm:py-24"
      >
        <small className="text-sm text-[var(--dim)]">
          02 &nbsp; / &nbsp; {zh ? '双环与自适应架构' : 'Architecture & contracts'}
        </small>
        <h2 className="mt-5 text-[clamp(34px,5vw,66px)] font-medium dp-display">
          {zh ? '散落全网的信号，收敛为稳定有序的观测流。' : 'Scattered web signals, converged into deterministic streams.'}
        </h2>

        {/* Apple-style Sticky Scroll-Driven 3D Particle Stage */}
        <ArgusScrollStage zh={zh} />

        {/* L0a–L3 Adaptive Escalation Ladder */}
        <div className="my-7 rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-8">
          <small className="text-sm text-[var(--dim)]">
            {zh ? 'L0a–L3 自适应升级与降维阶梯 · 越靠前越轻快' : 'L0a–L3 adaptive routing ladder · lightest viable tier wins'}
          </small>
          <div className="mt-5 space-y-5 tabular-nums">
            {TIERS.map((tier, idx) => (
              <div key={tier.code}>
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-[15px]">
                  <span>
                    <b className="font-mono font-semibold">{tier.code}</b> · {tier.stack}
                  </span>
                  <span className="text-sm text-[var(--dim)]">{tier.cost[lang]}</span>
                </div>
                <div className="h-[7px] w-full overflow-hidden rounded-full bg-[var(--panel)]">
                  <motion.div
                    initial={{ scaleX: 0 }}
                    whileInView={{ scaleX: 1 }}
                    viewport={{ once: true, amount: 0.4 }}
                    transition={{ duration: 0.75, delay: idx * 0.08, ease: [0.2, 0.7, 0.25, 1] }}
                    className="h-full origin-left rounded-full"
                    style={{
                      width: `${tier.bar}%`,
                      background: tier.dim ? 'var(--dim)' : 'var(--accent)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
          <p className="mt-5 text-[15.5px] leading-relaxed text-[var(--dim)]">
            {zh
              ? 'Fake-200 分类器遵循防误杀不变量：包含正常 <article> 或 ≥3 段正文的深度文章即便提及 Cloudflare 或 502，也始终留在零成本的 L0a。'
              : 'Fake-200 anti-false-positive guardrails keep real articles mentioning Cloudflare or 502 fast and free at L0a.'}
          </p>
          <Link href="/news/argus-dual-loop" className="mt-2 inline-block font-medium text-[var(--accent)] hover:underline">
            {zh ? '阅读完整双环与降维解析 →' : 'Read the dual-loop deep dive →'}
          </Link>
        </div>

        {/* V2 Verifiable Provenance & 4-State Semantics */}
        <h3 className="mt-14 text-[clamp(24px,3.2vw,32px)] font-medium leading-tight dp-title">
          {zh ? '每个数字都有原件佐证，缺失绝不伪造成删除。' : 'Every value traces to raw bytes. Absence never fakes a deletion.'}
        </h3>
        <p className="my-5 text-lg leading-relaxed text-[var(--dim)]">
          {zh
            ? '切换下方 V2 SnapshotEvent 字段状态（以欧盟医疗器械医保目录追踪为例），查看 Argus 如何区分存在、明确否定、未提供与抓取失败。'
            : 'Toggle the V2 SnapshotEvent states below (using an illustrative EU MedTech reimbursement monitor) to see how Argus separates presence, explicit negation, omission, and fetch failure.'}
        </p>

        <div className="my-6 rounded-[20px] border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-8">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(FIELD_STATES) as StateKey[]).map((key) => {
              const pressed = key === stateKey
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => setStateKey(key)}
                  className={`min-h-[40px] cursor-pointer rounded-full border border-[var(--line)] px-4 py-1.5 font-mono text-xs font-medium transition-colors ${
                    pressed
                      ? 'bg-[var(--ink)] text-[var(--surface)]'
                      : 'bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--panel)]'
                  }`}
                >
                  {FIELD_STATES[key].label}
                </button>
              )
            })}
          </div>

          <div aria-live="polite" className="mt-6">
            <div className="rounded-xl bg-[var(--panel)] p-4 text-[14.5px] leading-relaxed text-[var(--ink)]">
              <div className="mb-1.5 font-mono text-xs text-[var(--dim)]">
                artifact://sha256/9f8e7d6c5b4a3928… · text/markdown
              </div>
              <p className="m-0">
                EU MDR Class IIb Schedule —{' '}
                <span className={stateKey === 'present' ? 'dp-ink' : undefined}>
                  Maximum statutory reimbursement is 265 EUR per cycle.
                </span>{' '}
                <span className={stateKey === 'explicit_false' ? 'dp-ink' : undefined}>
                  Pediatric use is not covered under this tariff.
                </span>
              </p>
            </div>

            <div className="mt-5 flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--line)] pb-3 font-mono text-sm">
              <span className="text-[var(--dim)]">{activeField.field}</span>
              <b className="font-semibold text-[var(--accent)]">{activeField.value}</b>
            </div>
            <p className="mt-4 text-[15.5px] leading-relaxed text-[var(--dim)]">
              {activeField[lang]}
            </p>
          </div>
        </div>
      </section>

      {/* Pure Typographic 2x2 Pillars (matching StudioWorkspace) */}
      <section className="mx-auto max-w-[1100px] border-b border-[var(--line)] px-6 py-16 sm:py-24">
        <div className="grid gap-10 sm:grid-cols-2">
          {pillars.map((item) => (
            <div key={item.title}>
              <h3 className="text-xl font-medium dp-title">{item.title}</h3>
              <p className="mt-2.5 leading-relaxed text-[var(--dim)]">{item.body}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  )
}
