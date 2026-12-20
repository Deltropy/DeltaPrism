import React from 'react'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { Guide } from '../guide'
import { listDeveloperDocs, readDeveloperDoc } from '@/lib/preset-pages'
import { settings } from '@/lib/public-content'
import { homeTitle, siteTitle } from '@/lib/site-metadata'
import { ogImageUrl } from '@/lib/og'
import { demo } from '@/lib/preset'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const [doc, siteSettings] = await Promise.all([readDeveloperDoc(slug), settings()])
  if (!doc) return {}
  const site = homeTitle(siteSettings, 'en', demo)
  const siteName = siteTitle(siteSettings, 'en', demo)
  const title = doc.page.en.title
  const description = doc.page.en.description || undefined
  const og = ogImageUrl({
    title,
    category: 'Developer Guide',
    author: doc.author || siteName,
    site: siteName,
    accent: siteSettings.darkAccent || undefined,
  })
  return {
    title: `${title} — ${site}`,
    description,
    alternates: { canonical: '/developers/' + encodeURIComponent(slug) },
    openGraph: {
      title,
      description,
      url: '/developers/' + encodeURIComponent(slug),
      type: 'article',
      images: [{ url: og, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [og] },
  }
}

export default async function CustomDeveloperDocPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const [doc, extraDocs] = await Promise.all([readDeveloperDoc(slug), listDeveloperDocs()])
  if (!doc) notFound()
  return <Guide page={doc.page} authors={doc.authors} author={doc.author} extraDocs={extraDocs} />
}
