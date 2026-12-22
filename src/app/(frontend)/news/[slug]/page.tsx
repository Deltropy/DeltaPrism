import React, { Suspense } from 'react'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { articles, articleBody, articleMeta, articleProtection, settings } from '@/lib/public-content'
import { ArticleReader } from '@/components/news/article-reader'
import { PostPasswordGate } from '@/components/news/password-gate'
import { NewsSkeleton } from '@/components/pending'
import { homeTitle, siteTitle } from '@/lib/site-metadata'
import { ogImageUrl } from '@/lib/og'
import { demo } from '@/lib/preset'
import { UNLOCK_COOKIE, hasUnlockedPost } from '@/lib/post-password'
import { seriesForPost } from '@/lib/series'
import type { Metadata } from 'next'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const [post, protection, siteSettings] = await Promise.all([
    articleMeta(slug),
    articleProtection(slug),
    settings(),
  ])
  if (!post) return {}
  const site = homeTitle(siteSettings, 'en', demo)
  const siteName = siteTitle(siteSettings, 'en', demo)
  const title = post.title.en
  const description = protection.passwordProtected
    ? 'This article is password-protected.'
    : post.excerpt.en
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
  const [posts, protection, cookieStore] = await Promise.all([
    articles(),
    articleProtection(slug),
    cookies(),
  ])
  const index = posts.findIndex((p) => p.slug === slug)
  const post = index >= 0 ? posts[index] : undefined
  if (!post) notFound()

  const unlocked =
    !protection.passwordProtected ||
    hasUnlockedPost(cookieStore.get(UNLOCK_COOKIE)?.value, slug, protection.passwordHash)

  if (!unlocked) {
    return (
      <PostPasswordGate
        post={{ ...post, passwordProtected: true, passwordHint: protection.passwordHint || post.passwordHint }}
      />
    )
  }

  const body = await articleBody(slug, posts, true)
  const newer = index > 0 ? posts[index - 1] : null
  const older = index >= 0 && index + 1 < posts.length ? posts[index + 1] : null
  const series = seriesForPost(posts, post)
  const related = posts.filter((p) => p.slug !== post.slug).slice(0, 2)
  return <ArticleReader post={{ ...post, ...body }} related={related} newer={newer} older={older} series={series} />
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
