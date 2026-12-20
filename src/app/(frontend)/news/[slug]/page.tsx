import React, { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { articles, articleBody, articleMeta, settings } from '@/lib/public-content'
import { ArticleReader } from '@/components/news/article-reader'
import { NewsSkeleton } from '@/components/pending'
import { homeTitle } from '@/lib/site-metadata'
import { demo } from '@/lib/preset'
import type { Metadata } from 'next'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const [post, siteSettings] = await Promise.all([articleMeta(slug), settings()])
  if (!post) return {}
  const site = homeTitle(siteSettings, 'en', demo)
  const title = post.title.en
  const description = post.excerpt.en
  return {
    title: title + ' — ' + site,
    description,
    alternates: { canonical: '/news/' + slug },
    openGraph: { title, description, url: '/news/' + slug, type: 'article' },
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
