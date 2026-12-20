import React, { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { articles, articleBody, articleMeta, settings } from '@/lib/public-content'
import { ArticleReader } from '@/components/news/article-reader'
import { NewsSkeleton } from '@/components/pending'
import { homeTitle, siteTitle } from '@/lib/site-metadata'
import { ogImageUrl } from '@/lib/og'
import { demo } from '@/lib/preset'
import type { Metadata } from 'next'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const [post, siteSettings] = await Promise.all([articleMeta(slug), settings()])
  if (!post) return {}
  const site = homeTitle(siteSettings, 'en', demo)
  const siteName = siteTitle(siteSettings, 'en', demo)
  const title = post.title.en
  const description = post.excerpt.en
  const og = ogImageUrl({ title, category: 'Article', site: siteName, accent: siteSettings.darkAccent || undefined })
  return {
    title: title + ' — ' + site,
    description,
    alternates: { canonical: '/news/' + slug },
    openGraph: { title, description, url: '/news/' + slug, type: 'article', images: [{ url: og, width: 1200, height: 630, alt: title }] },
    twitter: { card: 'summary_large_image', title, description, images: [og] },
  }
}

async function ArticleContent({ slug }: { slug: string }) {
  const [posts, body] = await Promise.all([articles(), articleBody(slug)])
  const post = posts.find(p => p.slug === slug)
  if (!post) notFound()
  const related = posts
    .filter((p) => p.slug !== post.slug)
    .slice(0, 2)
  return <ArticleReader post={{ ...post, ...body }} related={related} />
}

export default async function NewsArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  // Validate existence before Suspense so missing articles return a true HTTP 404.
  const meta = await articleMeta(slug)
  if (!meta) notFound()
  return (
    <Suspense fallback={<NewsSkeleton article />}>
      <ArticleContent slug={slug} />
    </Suspense>
  )
}
