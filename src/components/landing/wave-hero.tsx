'use client'

import { useOptions } from '@/components/site-options'
import { useWaveCanvas } from './use-wave-canvas'
import { motion } from 'motion/react'
import { AllProducts } from './all-products'
import { Play } from 'lucide-react'
import { useSite } from '@/components/theme-provider'

export function WaveHero() {
  const { t } = useSite()
  const { s, copy } = useOptions()
  const { heroRef, canvasRef } = useWaveCanvas()

  return (
    <div
      ref={heroRef}
      id="top"
      className="relative flex min-h-[calc(100dvh-var(--header-h))] flex-col items-center overflow-hidden pt-12 text-center sm:pt-20"
    >
      <div className="relative z-10 mx-auto max-w-4xl px-6">
        <div className="mb-5"><AllProducts /></div>
        <motion.h1 lang="en"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
          className="whitespace-nowrap text-[min(9.4vw,96px)] font-medium dp-display"
        >
          {t.brand}
        </motion.h1>
        <motion.p
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.62, delay: 0.07, ease: [0.22, 1, 0.36, 1] }}
          className="mx-auto mt-5 mb-8 max-w-3xl text-balance text-[clamp(20px,2.2vw,34px)] leading-[1.3] dp-title"
        >
          {copy('studioIntro') || t.tag}
        </motion.p>
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.62, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-wrap items-center justify-center gap-4"
        >
          <a
            href={s.studioUrl || "https://studio.deltropy.com"}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-[var(--ink)] px-6 py-3 text-[15px] font-medium text-[var(--surface)] transition-opacity hover:opacity-80"
          >
            {copy('studioAction') || t.try}
          </a>
          <a
            href="#movie"
            className="inline-flex min-h-[44px] items-center gap-2 px-2 py-2 text-[15px] text-[var(--ink)] transition-colors hover:text-[var(--accent)]"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            <span>{t.movie}</span>
          </a>
        </motion.div>
      </div>

      <div className="pointer-events-none relative mt-auto h-[clamp(190px,40vh,430px)] w-full">
        <canvas ref={canvasRef} aria-hidden="true" className="block h-full w-full" />
      </div>
    </div>
  )
}
