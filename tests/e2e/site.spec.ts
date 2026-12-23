import { expect, test } from '@playwright/test'
import { brand } from '../../src/config/brand'

for (const width of [390, 1440]) {
  test(`brand and first screen at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/?homeStyle=classic')
    const mark = page.locator('header img').first()
    await expect(mark).toHaveAttribute('src', brand.logo)
    await expect.poll(() => mark.evaluate(el => (el as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    await expect(page.getByRole('heading', { name: brand.name, exact: true })).toBeVisible()
    expect(await page.locator('#briefing').evaluate(e => e.getBoundingClientRect().top)).toBeGreaterThanOrEqual(844)
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(width)
    await expect(page.locator('main h1')).toHaveCSS('opacity', '1')
    await page.screenshot({ path: info.outputPath('home.png') })
    await page.getByRole('combobox',{name:'Appearance'}).click()
    await page.getByRole('option',{name:'Dark'}).click()
    await expect(mark).toHaveAttribute('src', brand.darkLogo)
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await page.getByRole('combobox',{name:'Language'}).click()
    await page.getByRole('listbox',{name:'Language'}).getByRole('option',{name:'简体中文'}).click()
    await expect(page.getByRole('heading', { name: '最新资讯' })).toBeVisible()
    await page.getByRole('link', { name: '向下浏览资讯' }).click()
    await expect(page.locator('#briefing h2')).toBeInViewport()
    await expect(page.locator('header')).toHaveCSS('position', 'fixed')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang', 'zh-CN')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  })
}

test('study animation responds to scrolling', async ({ page }) => {
  await page.goto('/product/deltarag')
  const stage = page.locator('main [data-drift-stage]')
  const progress = () => stage.evaluate(el => Number.parseFloat((el as HTMLElement).style.getPropertyValue('--p')))
  await expect.poll(progress).toBeGreaterThanOrEqual(0)
  await stage.scrollIntoViewIfNeeded()
  await stage.evaluate(el => el.scrollIntoView({ block: 'start', behavior: 'instant' }))
  await expect.poll(progress).toBeLessThan(.2)
  await stage.evaluate(el => el.scrollIntoView({ block: 'end', behavior: 'instant' }))
  await expect.poll(progress).toBeGreaterThan(.8)
})

test('sitemap, robots, search and public collection access', async ({ request }) => {
  const sitemap = await request.get('/sitemap.xml')
  expect(sitemap.ok()).toBe(true)
  const xml = await sitemap.text()
  expect(xml).toContain('/news')
  expect(xml).toContain('/product/deltaprism')
  const robots = await request.get('/robots.txt')
  expect(robots.ok()).toBe(true)
  expect(await robots.text()).toMatch(/Sitemap:\s+\S+\/sitemap\.xml/)
  const search = await request.get('/api/search?q=deltaprism&lang=en')
  expect(search.ok()).toBe(true)
  const hits = (await search.json()).hits as { href: string }[]
  expect(hits.some(hit => hit.href === '/product/deltaprism')).toBe(true)
  expect((await request.get('/api/webhooks')).status()).toBe(403)
  expect((await request.get('/api/users')).status()).toBe(403)
  const pages = await request.get('/api/pages?limit=50&draft=true')
  expect(pages.ok()).toBe(true)
  for (const doc of (await pages.json()).docs as { _status?: string }[]) {
    expect(doc._status === undefined || doc._status === 'published').toBe(true)
  }
  const members = await request.get('/api/members?limit=50')
  expect(members.ok()).toBe(true)
  for (const doc of (await members.json()).docs as { listed?: boolean; account?: unknown }[]) {
    expect(doc.listed === undefined || doc.listed === true).toBe(true)
    expect(doc.account).toBeUndefined()
  }
  const registration = await request.post('/api/members/register', {
    data: { name: 'Ada Lovelace', email: 'ada@example.com', password: 'correct-horse' },
  })
  expect(registration.status()).toBe(403)
  expect((await registration.json()).error).toBe('registration_closed')
})

test('Payload console and bilingual demo data', async ({ page, request }) => {
  expect((await request.get('/admin')).status()).toBe(404)
  await page.goto('/console')
  await expect(page.locator('input[type=email], input[name=email]').first()).toBeVisible({ timeout: 20000 })
  const response = await request.get('/api/posts?locale=all&limit=100')
  expect(response.ok()).toBe(true)
  const { docs } = await response.json()
  for (const slug of ['introducing-deltropy-and-deltaprism', 'citation-drift-across-revisions']) {
    const post = docs.find((doc: { slug: string }) => doc.slug === slug) as {
      markdown?: Record<string, string> | null
      body?: Record<string, { root?: { children?: unknown[] } }> | null
    }
    for (const lang of ['en', 'zh-CN']) {
      const markdown = post.markdown?.[lang]
      const children = post.body?.[lang]?.root?.children
      expect(typeof markdown === 'string' ? markdown.length > 100 : Array.isArray(children) && children.length > 1).toBe(true)
    }
  }
})
