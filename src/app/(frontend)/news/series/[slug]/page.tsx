import React from 'react'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { articles, settings } from '@/lib/public-content'
import { findSeriesBySlug } from '@/lib/series'
import { homeTitle } from '@/lib/site-metadata'
import { demo } from '@/lib/preset'
import { SeriesView } from '@/components/news/series-view'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const [posts, siteSettings] = await Promise.all([articles(), settings()])
  const found = findSeriesBySlug(posts, slug)
  if (!found) return {}
  return {
    title: `${found.name} — ${homeTitle(siteSettings, 'en', demo)}`,
    description: `${found.posts.length} articles in ${found.name}.`,
    alternates: { canonical: `/news/series/${encodeURIComponent(found.slug)}` },
  }
}

export default async function NewsSeriesPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const posts = await articles()
  const found = findSeriesBySlug(posts, slug)
  if (!found) notFound()
  return <SeriesView name={found.name} posts={found.posts} />
}
