import { normalizeConsoleLinks } from '../../src/lib/admin-links'
import { expect, test } from 'vitest'
import { NAV_GROUPS } from '../../src/config/site'
import { navigationPanel } from '../../src/lib/navigation'

const organization = NAV_GROUPS.find((group) => group.id === 'organization')!

test('organization panel hides the More column when only primary links remain', () => {
  const withoutAdmin = organization.items.filter(
    (item) => !item.href.startsWith('/admin') && !item.href.startsWith('/console') && item.href !== '/news?category=organization',
  )
  const panel = navigationPanel({ ...organization, items: withoutAdmin })
  expect(panel.secondaryItems).toEqual([])
  expect(panel.showSecondary).toBe(false)
  expect(panel.primary.map((item) => item.href)).toEqual(['/organization', '/organization/graph', '/news'])
})

test('organization panel keeps the More column while secondary links exist', () => {
  const panel = navigationPanel(organization)
  expect(panel.showSecondary).toBe(true)
  expect(panel.secondaryItems.map((item) => item.href)).toEqual(['/news?category=organization', '/console'])
})

test('products panel always keeps its resource column', () => {
  const products = NAV_GROUPS.find((group) => group.id === 'products')!
  expect(navigationPanel(products).showSecondary).toBe(true)
})

test('saved CMS menu entries open Console and leave other URLs intact', () => {
  const links = ['/admin', '/admin/?lang=zh', '/admin#top', '/administrator', 'https://example.org/admin'].map(href => ({ href }))
  normalizeConsoleLinks(links)
  expect(links.map(item => item.href)).toEqual(['/console', '/console?lang=zh', '/console#top', '/administrator', 'https://example.org/admin'])
})
