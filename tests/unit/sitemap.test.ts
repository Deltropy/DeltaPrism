import { expect, test } from 'vitest'
import { BLANK_PATHS, DEMO_PATHS } from '../../src/lib/sitemap'

test('demo sitemap covers public product, research and organization routes', () => {
  for (const path of ['/', '/news', '/product/argus', '/product/deltaprism', '/experiments/exp10', '/changelog', '/organization/members']) {
    expect(DEMO_PATHS).toContain(path)
  }
  expect(DEMO_PATHS).not.toContain('/admin')
})

test('blank sitemap stays on the generic site routes', () => {
  expect(BLANK_PATHS).toEqual(['/', '/news', '/news/archive', '/moments', '/organization/members'])
})
