import React from 'react'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { publicStudy } from '@/lib/public-studies'
import { StudyViewer } from '@/components/studies/study-viewer'
import { settings } from '@/lib/public-content'
import { homeTitle, siteTitle } from '@/lib/site-metadata'
import { ogImageUrl } from '@/lib/og'
import { demo } from '@/lib/preset'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const [study, siteSettings] = await Promise.all([publicStudy(slug), settings()])
  if (!study) return {}
  const site = homeTitle(siteSettings, 'en', demo)
  const siteName = siteTitle(siteSettings, 'en', demo)
  const title = `${study.code} · ${study.titles.en}`
  const description = study.summaries.en.finding || study.summaries.en.method
  const og = ogImageUrl({
    title,
    category: 'Research Study',
    author: study.author || siteName,
    site: siteName,
    accent: siteSettings.darkAccent || undefined,
  })
  return {
    title: `${title} — ${site}`,
    description,
    alternates: { canonical: '/experiments/' + encodeURIComponent(slug) },
    openGraph: {
      title,
      description,
      url: '/experiments/' + encodeURIComponent(slug),
      type: 'article',
      images: [{ url: og, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [og] },
  }
}

export default async function StudyPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const study = await publicStudy(slug)
  if (!study) notFound()
  return <StudyViewer study={study} authors={study.authors} author={study.author} />
}
