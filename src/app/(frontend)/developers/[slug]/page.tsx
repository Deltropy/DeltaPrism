import React from 'react'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { Guide } from '../guide'
import { listDeveloperDocs, readDeveloperDoc } from '@/lib/preset-pages'
import { settings } from '@/lib/public-content'
import { homeTitle } from '@/lib/site-metadata'
import { demo } from '@/lib/preset'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const [doc, siteSettings] = await Promise.all([readDeveloperDoc(slug), settings()])
  if (!doc) return {}
  const site = homeTitle(siteSettings, 'en', demo)
  return {
    title: `${doc.page.en.title} — ${site}`,
    description: doc.page.en.description || undefined,
    alternates: { canonical: '/developers/' + encodeURIComponent(slug) },
  }
}

export default async function CustomDeveloperDocPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const [doc, extraDocs] = await Promise.all([readDeveloperDoc(slug), listDeveloperDocs()])
  if (!doc) notFound()
  return <Guide page={doc.page} authors={doc.authors} author={doc.author} extraDocs={extraDocs} />
}
