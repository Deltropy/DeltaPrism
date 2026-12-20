'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import { CodeSnippet } from '@/components/ui/code-snippet'
import { SITE_CONFIG } from '@/config/site'

const SETUP_CMD = `git clone ${SITE_CONFIG.argusRepo}.git && cd DeltaArgus
uv sync --extra dev
uv run python -m argus onboard-project "Track EU MDR guidance, Notified Body queues & reimbursement tariffs"`

const RUN_CMD = `uv run python -m argus create-topic <topic_id>
uv run python -m argus run-all --auto-heal
uv run python -m argus daemon --webhook-port 8787`

export function ArgusQuickstart({ zh }: { zh: boolean }) {
  return (
    <section
      id="start"
      className="mx-auto w-[min(90%,760px)] py-16 sm:py-24"
    >
      <small className="text-sm text-[var(--dim)]">
        03 &nbsp; / &nbsp; {zh ? '本地运行' : 'Quick start'}
      </small>
      <h2 className="mt-5 text-[clamp(34px,5vw,66px)] font-medium dp-display">
        {zh ? '用一条调研问题，启动你的第一条观测流。' : 'Launch your first observation stream locally.'}
      </h2>
      <p className="my-6 text-lg leading-relaxed text-[var(--dim)]">
        {zh
          ? '需要 Python 3.12+ 与 uv，本地单机即可运行。配置 LLM_API_KEY 后，先从消费侧拆解调研目标与主题：'
          : 'Requires Python 3.12+ and uv. Configure LLM_API_KEY, then decompose a research goal into topics and tickets:'}
      </p>
      <CodeSnippet command={SETUP_CMD} />
      <p className="my-6 text-lg leading-relaxed text-[var(--dim)]">
        {zh
          ? '生成并验证采集脚本，随后交给快环按计划自动值守与自愈：'
          : 'Generate and verify the fetcher in a sandbox, then hand routine monitoring and self-healing to the daemon:'}
      </p>
      <CodeSnippet command={RUN_CMD} />

      <div className="mt-9 flex flex-wrap items-center gap-6">
        <a
          href={SITE_CONFIG.argusRepo}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-[var(--ink)] px-6 py-3 text-[15px] font-medium text-[var(--surface)] transition-opacity hover:opacity-80"
        >
          <span>GitHub · DeltaArgus</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </a>
        <Link
          href="/news/introducing-argus"
          className="inline-flex items-center gap-1.5 text-[15px] hover:underline"
        >
          <span>{zh ? '产品发布新闻' : 'Announcement'}</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          href="/news/argus-dual-loop"
          className="inline-flex items-center gap-1.5 text-[15px] hover:underline"
        >
          <span>{zh ? '架构技术博客' : 'Engineering blog'}</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </section>
  )
}
