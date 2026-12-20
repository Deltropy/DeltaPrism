'use client'

import Link from 'next/link'
import { motion } from 'motion/react'
import { ArrowUpRight } from 'lucide-react'
import { AllProducts } from '@/components/landing/all-products'
import { SITE_CONFIG } from '@/config/site'
import { useArgusCanvas } from './use-argus-canvas'

export function ArgusHero({ zh }: { zh: boolean }) {
  const { heroRef, canvasRef } = useArgusCanvas()

  return (
    <div
      ref={heroRef}
      id="top"
      className="relative flex min-h-[calc(100dvh-var(--header-h))] flex-col items-center overflow-hidden pt-12 text-center sm:pt-20"
    >
      <div className="relative z-10 mx-auto max-w-4xl px-6">
        <div className="mb-5">
          <AllProducts />
        </div>

        <motion.h1
          lang="en"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
          className="whitespace-nowrap text-[min(9.4vw,96px)] font-medium dp-display"
        >
          Argus
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.62, delay: 0.07, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-5 mb-8 max-w-3xl text-balance text-[clamp(20px,2.2vw,34px)] leading-[1.3] dp-title"
        >
          {zh
            ? '从一个调研问题出发，持续侦察、采集并核验演变中的世界。'
            : 'Start with one research question. Scout, collect, and verify as the web evolves.'}
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.62, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-wrap items-center justify-center gap-5"
        >
          <a
            href={SITE_CONFIG.argusRepo}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-full bg-[var(--ink)] px-6 py-3 text-[15px] font-medium text-[var(--surface)] transition-opacity hover:opacity-80"
          >
            <span>GitHub · DeltaArgus</span>
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </a>
          <a
            href="#scan"
            className="inline-flex min-h-[44px] items-center gap-1.5 px-2 py-2 text-[15px] text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
          >
            <span>{zh ? '看看它如何工作' : 'See how it works'}</span>
          </a>
          <Link
            href="/news/argus-dual-loop"
            className="inline-flex min-h-[44px] items-center gap-1.5 px-2 py-2 text-[15px] text-[var(--dim)] transition-colors hover:text-[var(--accent)]"
          >
            <span>{zh ? '技术博客' : 'Engineering blog'}</span>
          </Link>
        </motion.div>
      </div>

      <div className="pointer-events-none relative mt-auto h-[clamp(210px,42vh,440px)] w-full">
        <canvas ref={canvasRef} aria-hidden="true" className="block h-full w-full" />
      </div>
    </div>
  )
}
