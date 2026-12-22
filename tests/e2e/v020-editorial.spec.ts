import { test, expect } from '@playwright/test'

test('moments timeline renders with tag filtering and RSS feed', async ({ page, request }) => {
  await page.goto('/moments')
  await expect(page.locator('h1')).toContainText('Moments')
  await expect(page.locator('article').first()).toBeVisible()

  await page.getByRole('button', { name: /Argus/ }).first().click()
  await expect(page.locator('article')).toHaveCount(1)
  await expect(page.locator('article').first()).toContainText('Argus')

  const rss = await request.get('/moments/rss.xml')
  expect(rss.status()).toBe(200)
  const xml = await rss.text()
  expect(xml).toContain('<rss version="2.0"')
  expect(xml).toContain('/moments#moment-')
})

test('article series card, dedicated series page, reading progress, and archive badge work together', async ({ page }) => {
  await page.goto('/news/introducing-argus')
  await expect(page.locator('[data-reading-progress]')).toHaveCount(1)
  const seriesCard = page.locator('aside[aria-label="Article series"]')
  await expect(seriesCard).toBeVisible()
  await expect(seriesCard).toContainText('Argus Deep Dive')
  await expect(seriesCard).toContainText('Part 1 of 2')

  await seriesCard.locator('a[href^="/news/series/"]').click()
  await expect(page).toHaveURL(/\/news\/series\/argus-deep-dive/)
  await expect(page.locator('h1')).toHaveText('Argus Deep Dive')
  await expect(page.locator('main ol li')).toHaveCount(2)

  await page.goto('/news/archive')
  await expect(page.locator('section[aria-label="Series"] a[href="/news/series/argus-deep-dive"]')).toBeVisible()
})

test('llms.txt, llms-full.txt, and post unlock endpoint respond cleanly', async ({ request }) => {
  const index = await request.get('/llms.txt')
  expect(index.status()).toBe(200)
  const indexText = await index.text()
  expect(indexText).toContain('# Deltropy')
  expect(indexText).toContain('/news/introducing-argus')

  const full = await request.get('/llms-full.txt')
  expect(full.status()).toBe(200)
  expect(await full.text()).toContain('# Full Articles')

  const bad = await request.post('/api/posts/unlock', { data: { slug: '', password: '' } })
  expect(bad.status()).toBe(400)

  const openPost = await request.post('/api/posts/unlock', {
    data: { slug: 'introducing-argus', password: 'wrong' },
  })
  expect(openPost.status()).toBe(404)
})
