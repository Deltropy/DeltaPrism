import React from 'react'
import { CHANGELOG_PRODUCTS, getProductChangelog } from '@/lib/changelog'
import { ChangelogBrowser } from '@/components/changelog-browser'

export default async function ChangelogPage({
  searchParams,
}: {
  searchParams: Promise<{ product?: string | string[] }>
}) {
  const { product } = await searchParams
  const requested = typeof product === 'string' ? product : ''
  const products = CHANGELOG_PRODUCTS.map((item) => ({
    commits: 'commits' in item && item.commits,
    id: item.id,
    name: item.name,
    entries: getProductChangelog(item),
    sourceUrl: item.sourceUrl,
    linkBase: item.linkBase,
    repositoryUrl: item.repositoryUrl,
  }))
  const initialId = products.some((item) => item.id === requested) ? requested : products[0].id

  return (
    <main className="mx-auto my-12 w-[min(90%,850px)] sm:my-24">
      <h1 className="text-[clamp(40px,6vw,78px)] font-medium dp-display">
        Changelog
      </h1>
      <ChangelogBrowser products={products} initialId={initialId} />
    </main>
  )
}
