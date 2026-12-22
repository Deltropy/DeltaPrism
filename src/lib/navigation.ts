import type { NavGroupConfig } from '@/config/site'

const SECONDARY: Record<string, string[]> = {
  newsroom: ['/news?category=research'],
  research: ['/experiments/exp9', '/experiments/exp10'],
  products: ['/products'],
  developers: ['/developers/feeds', '/changelog'],
  organization: ['/console', '/admin', '/news?category=organization'],
}

export function navigationPanel(group: NavGroupConfig) {
  const secondary = new Set(SECONDARY[group.id] ?? [])
  const primary = group.items.filter((item) => !secondary.has(item.href))
  const secondaryItems = group.items.filter((item) => secondary.has(item.href))
  return {
    primary,
    secondaryItems,
    showSecondary: secondaryItems.length > 0 || group.id === 'products',
  }
}
