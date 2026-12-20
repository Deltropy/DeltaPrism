import { expect, test } from 'vitest'
import { DELTROPY_SEARCH_DESCRIPTION, homeTitle, pageTitle, searchDescription, siteTitle } from '../../src/lib/site-metadata'
import { isAdminLink } from '../../src/lib/admin-links'

test('site titles use current language and configured values', () => {
  expect(siteTitle({title:'Example', titleZh:'示例'}, 'zh-CN', false)).toBe('示例')
  expect(siteTitle({title:'Example'}, 'ja', false)).toBe('Example')
  expect(homeTitle({}, 'zh-CN', true)).toContain('为不断演变的世界而构建')
  expect(homeTitle({}, 'en', false)).toBe('My Site')
  expect(pageTitle('/news', {}, 'fr')).toBe('Actualités')
  expect(pageTitle('/product/deltarag', {}, 'zh-CN')).toBe('DeltaRAG Studio')
  expect(pageTitle('/product/argus', {}, 'zh-CN')).toBe('Argus')
  expect(pageTitle('/news', {newsTitleZh:'动态'}, 'zh-CN')).toBe('动态')
})

test('admin link matching preserves unrelated routes', () => {
  for (const href of ['/admin','/admin/collections/posts','/admin?foo=1','https://example.com/admin#nav','admin']) {
    expect(isAdminLink(href)).toBe(true)
  }
  for (const href of ['/administrator','/news/admin-guide','/news?q=admin']) expect(isAdminLink(href)).toBe(false)
})

test('Deltropy SEO description respects site settings and stays out of blank installations', () => {
  expect(searchDescription({}, true)).toBe(DELTROPY_SEARCH_DESCRIPTION)
  expect(searchDescription({description:'  '}, true)).toBe(DELTROPY_SEARCH_DESCRIPTION)
  expect(searchDescription({description:'Custom summary'}, true)).toBe('Custom summary')
  expect(searchDescription({}, false)).toBe('Blog')
})
