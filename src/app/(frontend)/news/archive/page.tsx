import React, { Suspense } from 'react'
import type { Metadata } from 'next'
import { articles, settings } from '@/lib/public-content'
import { ArchiveView } from '@/components/news/archive-view'
import { NewsSkeleton } from '@/components/pending'
import { homeTitle } from '@/lib/site-metadata'
import { demo } from '@/lib/preset'

export async function generateMetadata(): Promise<Metadata> {
  const site = homeTitle(await settings(), 'en', demo)
  return {
    title: `Archive — ${site}`,
    alternates: { canonical: '/news/archive' },
  }
}

async function ArchiveContent() {
  const posts = await articles()
  return <ArchiveView posts={posts} />
}

export default function NewsArchivePage() {
  return (
    <Suspense fallback={<NewsSkeleton />}>
      <ArchiveContent />
    </Suspense>
  )
}
