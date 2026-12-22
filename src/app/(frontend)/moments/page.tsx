import React from 'react'
import type { Metadata } from 'next'
import { moments } from '@/lib/moments'
import { settings } from '@/lib/public-content'
import { homeTitle } from '@/lib/site-metadata'
import { demo } from '@/lib/preset'
import { MomentsFeed } from '@/components/moments/moments-feed'

export async function generateMetadata(): Promise<Metadata> {
  const s = await settings()
  return {
    title: 'Moments — ' + homeTitle(s, 'en', demo),
    description: 'Short-form updates, release notes, and research milestones.',
    alternates: {
      canonical: '/moments',
      types: { 'application/rss+xml': '/moments/rss.xml' },
    },
  }
}

export default async function MomentsPage({
  searchParams,
}: {
  searchParams: Promise<{ tag?: string }>
}) {
  const [items, params] = await Promise.all([moments(), searchParams])
  return <MomentsFeed items={items} initialTag={params.tag} />
}
