'use client'

import { HomeBlocks } from './home-blocks'
import { AnnouncementBanner } from '@/components/home/announcement-banner'
import type { PublicAnnouncement } from '@/lib/announcements'

import { heroText } from '@/config/hero'
import { useOptions } from '@/components/site-options'
import { HomeProducts } from './home-products'
import { HomeResearch } from './home-research'
import { SITE_CONFIG } from '@/config/site'
import React from 'react'
import { motion } from 'motion/react'
import { ArrowDown } from 'lucide-react'
import { useSite } from '@/components/theme-provider'
import { Briefing } from '../news/briefing'
import { DoorStory } from './door-story'
import { OceanScene } from './ocean-scene'
import { SubscribeBand } from '@/components/subscribe-band'
import { type EditorialPost } from '@/lib/content/posts'

export function DeltropyHome({ posts, notices }: { posts: EditorialPost[]; notices: PublicAnnouncement[] }) {
  const { locale } = useSite()
  const { s, copy } = useOptions()
  const isZh = locale.startsWith('zh')

  return (
    <main id="top" className="overflow-x-clip">
      <HomeBlocks style="classic" ocean blocks={{brand:<DoorStory enabled={!s.heroImage && s.showNews !== false}>
        <section className="ocean-hero relative flex min-h-dvh flex-col items-center overflow-hidden pt-[calc(var(--header-h)+clamp(36px,8svh,110px))] text-center text-white">
          <OceanScene />
          <AnnouncementBanner notices={notices} ocean/>
          <div className="relative z-10 mx-auto max-w-4xl px-5 [text-shadow:0_2px_24px_#00224466]">
            <motion.h1 lang={locale}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
              className="text-[clamp(54px,min(10vw,14svh),124px)] font-medium dp-display"
            >
              {copy('headline') || s.organization || SITE_CONFIG.organization}
            </motion.h1>

            <motion.p lang={locale}
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.62, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto mt-3 max-w-3xl text-balance text-[clamp(21px,min(2.8vw,4.4svh),38px)] font-normal leading-[1.25] dp-title"
            >
              {copy('tagline') || heroText[locale][0]}
            </motion.p>

            <motion.p lang={locale}
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.62, delay: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="mx-auto mt-4 max-w-2xl text-balance text-[clamp(15px,1.4vw,19px)] leading-relaxed text-white/85"
            >
              {copy('mission') || heroText[locale][1]}
            </motion.p>
          </div>

          <div className="relative mt-6 min-h-[310px] w-full flex-1">
            {s.showNews !== false && <a
              href="#briefing"
              aria-label={locale === 'en' ? 'Scroll to the briefing' : heroText[locale][2]}
              className="pointer-events-auto absolute bottom-6 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full border border-white/45 bg-slate-950/30 px-4 py-2 text-sm text-white backdrop-blur-md transition-colors hover:bg-slate-950/55"
            >
              <span>{copy('scrollLabel') || heroText[locale][2]}</span>
              <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
            </a>}
          </div>
        </section>
      </DoorStory>,
      news:<Briefing posts={posts} />,
      products:s.showProducts !== false && <HomeProducts isZh={isZh} />,
      research:s.showResearch !== false && <HomeResearch isZh={isZh} />,
      subscribe:s.showSubscribe !== false && <div className="mx-auto max-w-[1360px] px-4 py-14 sm:px-6 lg:px-8">
        <SubscribeBand />
      </div>,
      }}/>
    </main>
  )
}
