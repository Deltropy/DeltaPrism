import type { Metadata } from 'next'
import { cms, settings } from '@/lib/public-content'
import { getAllEditorialPosts } from '@/lib/content/preset-posts'
import { reports } from '@/lib/content/reports'
import { knowledgeGraph, presetGraph, type KnowledgeGraphData } from '@/lib/content/graph'
import { KnowledgeGraph } from '@/components/graph/knowledge-graph'
import { homeTitle } from '@/lib/site-metadata'
import { demo } from '@/lib/preset'

export async function generateMetadata(): Promise<Metadata> {
  const site = homeTitle(await settings(), 'en', demo)
  return {
    title: 'Knowledge Graph — ' + site,
    description: 'Explore citation links and backlinks between articles and attachments.',
  }
}

export default async function GraphPage({ searchParams }: { searchParams: Promise<{ focus?: string | string[] }> }) {
  const params = await searchParams
  const focus = typeof params.focus === 'string' ? params.focus : undefined
  const client = await cms()
  const data: KnowledgeGraphData = client
    ? await knowledgeGraph(client)
    : demo ? presetGraph([...getAllEditorialPosts(), ...reports]) : { nodes: [], edges: [], postCount: 0, fileCount: 0 }
  return <KnowledgeGraph data={data} initialFocus={focus} />
}
