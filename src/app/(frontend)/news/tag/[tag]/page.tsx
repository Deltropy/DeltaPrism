import React from 'react'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { articles, settings } from '@/lib/public-content'
import { TagView } from '@/components/news/tag-view'
import { homeTitle } from '@/lib/site-metadata'
import { demo } from '@/lib/preset'

function decodeTag(raw: string) {
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export async function generateMetadata({ params }: { params: Promise<{ tag: string }> }): Promise<Metadata> {
  const { tag: rawTag } = await params
  const tag = decodeTag(rawTag)
  const site = homeTitle(await settings(), 'en', demo)
  return {
    title: `#${tag} — ${site}`,
    alternates: { canonical: '/news/tag/' + encodeURIComponent(tag) },
  }
}

export default async function NewsTagPage({ params }: { params: Promise<{ tag: string }> }) {
  const { tag: rawTag } = await params
  const tag = decodeTag(rawTag)
  const lower = tag.toLowerCase()
  const posts = (await articles()).filter((post) => post.tags.some((t) => t.toLowerCase() === lower))
  if (!posts.length) notFound()
  const canonicalTag = posts[0].tags.find((t) => t.toLowerCase() === lower) || tag
  return <TagView tag={canonicalTag} posts={posts} />
}
