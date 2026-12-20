import React from 'react'
import { notFound } from 'next/navigation'
import { articles, articleBody, articleMeta, settings } from '@/lib/public-content'
import { ArticleReader } from '@/components/news/article-reader'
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

export default async function NewsArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params
  const [posts, body] = await Promise.all([articles(), articleBody(slug)])
  const post = posts.find(p => p.slug === slug)
  if (!post) notFound()
  const related = posts
    .filter((p) => p.slug !== post.slug)
    .slice(0, 2)
  return <ArticleReader post={{ ...post, ...body }} related={related} />
}
