import type { ChangelogEntry } from '@/lib/changelog-parser'

export interface ProductAction {
  href: string
  label: string
  external?: boolean
}

export interface ProductPoint {
  title: string
  body: string
}

export interface ProductChangelog {
  heading: string
  intro?: string
  entries: ChangelogEntry[]
  sourceUrl: string
  linkBase: string
  repositoryUrl: string
  viewAllLabel: string
}

export type ProductBlock =
  | { kind: 'prose'; heading: string; body: string }
  | { kind: 'grid'; heading: string; intro?: string; items: ProductPoint[] }
  | { kind: 'code'; heading: string; intro?: string; samples: Array<{ caption?: string; code: string }> }
  | { kind: 'links'; heading: string; intro?: string; items: ProductAction[] }
