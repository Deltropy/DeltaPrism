import { NewsSkeleton } from '@/components/pending'
import React, { Suspense } from 'react'
import { articles } from '@/lib/public-content'
import { NewsIndex } from '@/components/news/news-index'

type Props = { searchParams: Promise<{category?: string | string[]}> }
async function NewsList({searchParams}:Props) {
  const [posts, {category}] = await Promise.all([articles(), searchParams])
  const filter = Array.isArray(category) ? category[0] : category
  return <NewsIndex key={filter || 'all'} posts={posts} category={filter} />
}

export default function NewsPage(props:Props) {
  return (
    <Suspense fallback={<NewsSkeleton />}>
      <NewsList {...props} />
    </Suspense>
  )
}
