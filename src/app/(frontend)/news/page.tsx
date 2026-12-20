import { NewsSkeleton } from '@/components/pending'
import React, { Suspense } from 'react'
import { articles } from '@/lib/public-content'
import { NewsIndex } from '@/components/news/news-index'

async function NewsList() {
  const posts = await articles()
  return <NewsIndex posts={posts} />
}

export default function NewsPage() {
  return (
    <Suspense fallback={<NewsSkeleton />}>
      <NewsList />
    </Suspense>
  )
}
