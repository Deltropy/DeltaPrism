import { test, expect } from '@playwright/test'

test('header dismissal animates before the panel unmounts', async ({page}) => {
  await page.goto('/')
  const panel = page.locator('.dp-panel')
  await page.getByRole('button',{name: 'Developers'}).hover()
  await expect(panel).toBeVisible()
  await panel.evaluate(element => {
    const sample = () => {
      const alpha = Number(getComputedStyle(element.firstElementChild!).opacity)
      if (getComputedStyle(element).opacity !== '1') throw Error('Panel background must stay opaque')
      if (alpha > 0 && alpha < 1) document.body.dataset.fading = 'true'
      else if (element.isConnected) requestAnimationFrame(sample)
    }
    requestAnimationFrame(sample)
  })
  await page.mouse.move(20,800)
  await expect(panel).toHaveCount(0)
  await expect(page.locator('body')).toHaveAttribute('data-fading','true')
})

test('developer guides link to dedicated, readable pages', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button',{name:'Developers'}).hover()
  const panel = page.locator('.dp-panel')
  await expect(panel).not.toContainText('pip install')
  const links = await panel.locator('a').evaluateAll(nodes => nodes.map(n => n.getAttribute('href')))
  expect(links).toEqual(['/developers/studio','/developers/cli','/developers/argus','/developers/seed','/developers/prism','/developers/feeds','/changelog'])
  await page.setViewportSize({width:375,height:812})
  for (const href of links.slice(0,6)) {
    await page.goto(href!)
    await expect(page.locator('article h2')).toHaveCount(3)
    await expect(page.locator('main [aria-current=page]')).toHaveAttribute('href', href!)
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(375)
  }
})

test('preset pages keep their original routes and redirect legacy /p paths', async ({ page, request }) => {
  await page.goto('/organization')
  await expect(page.locator('.org-columns article')).toHaveCount(3)
  await expect(page.locator('.org-columns h3').first()).toHaveText('Observe the world')
  const legacy = await request.get('/p/deltropy-cli?lang=zh-CN', { maxRedirects: 0 })
  expect(legacy.status()).toBe(308)
  const target = new URL(legacy.headers().location, legacy.url())
  expect(target.pathname + target.search).toBe('/developers/cli?lang=zh-CN')
  const sitemap = await (await request.get('/sitemap.xml')).text()
  expect(sitemap).toContain('/developers/cli')
  expect(sitemap).not.toContain('/p/deltropy-')
})

test('published article body is readable and anonymous settings writes are denied', async ({page,request}) => {
  await page.goto('/news/introducing-deltropy-and-deltaprism')
  await expect(page.locator('.dp-paper p').first()).toBeVisible()
  const response = await request.post('/api/globals/site-settings',{data:{}})
  expect([401,403]).toContain(response.status())
})

test('feed guide commands default to the configured public origin', async ({page}) => {
  await page.goto('/developers/feeds')
  const origin = new URL(page.url()).origin
  const snippets = page.locator('article pre code')
  await expect(snippets.first()).toBeVisible()
  const commands = (await snippets.allInnerTexts()).join('\n')
  expect(commands).toContain(`${origin}/rss.xml`)
  expect(commands).toContain(`${origin}/atom.xml`)
  expect(commands).toContain(`${origin}/feed.json`)
  expect(commands).not.toContain('localhost:3000')
  const article = page.locator('article')
  await expect(article).toContainText('public address configured in Site settings')
  await expect(article).not.toContainText('default local port')
})

test('changelog page switches between product release histories', async ({page}) => {
  await page.goto('/changelog')
  const main = page.locator('main')
  await expect(main).toContainText('v0.3.8')
  await expect(main.getByRole('link', {name: 'GitHub · CHANGELOG.md'})).toHaveAttribute(
    'href', 'https://github.com/Deltropy/DeltaRAG-Studio/blob/main/CHANGELOG.md',
  )
  await main.getByRole('button', {name: 'DeltaPrism', exact: true}).click()
  await expect(main.getByRole('button', {name: 'DeltaPrism', exact: true})).toHaveAttribute('aria-pressed', 'true')
  await expect(main).toContainText('v0.1.4')
  await expect(main.getByRole('link', {name: 'GitHub · CHANGELOG.md'})).toHaveAttribute(
    'href', 'https://github.com/Deltropy/DeltaPrism/blob/main/CHANGELOG.md',
  )
  await expect(page).toHaveURL(/product=deltaprism/)
  await main.getByRole('button', {name: 'DeltaSeed', exact: true}).click()
  await expect(main).toContainText('v0.1.0')
  await expect(main.getByRole('link', {name: 'GitHub · CHANGELOG.md'})).toHaveAttribute(
    'href', 'https://github.com/Deltropy/DeltaSeed/blob/main/CHANGELOG.md',
  )
  await page.goto('/changelog?product=deltaprism')
  await expect(page.locator('main').getByRole('button', {name: 'DeltaPrism', exact: true})).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('main')).toContainText('v0.1.4')
})

test('Argus starts at v0.1.0 for both live and offline updates',async({page})=>{
  const endpoint='https://api.github.com/repos/Deltropy/DeltaArgus/commits**'
  await page.route(endpoint,route=>route.fulfill({json:[{
    sha:'a'.repeat(40),commit:{committer:{date:'2026-12-22T00:00:00Z'},message:'New source filters'},
  }]}))
  await page.goto('/changelog')
  const main=page.locator('main')
  await main.getByRole('button',{name:'Argus',exact:true}).click()
  await expect(page).toHaveURL(/product=argus/)
  await expect(main).toContainText('New source filters')
  await expect(main.locator('summary')).toContainText('v0.1.0')
  await expect(main.locator('summary')).toContainText('Latest')
  await expect(main.getByRole('link',{name:'aaaaaaa'})).toHaveAttribute('href','https://github.com/Deltropy/DeltaArgus/commit/'+'a'.repeat(40))
  await page.route(endpoint,route=>route.abort())
  await page.reload()
  await expect(main.getByRole('button',{name:'Argus',exact:true})).toHaveAttribute('aria-pressed','true')
  await expect(main.getByRole('status')).toContainText('Saved copy')
  await expect(main.locator('summary')).toContainText('v0.1.0')
  await expect(main.locator('.dp-changelog li a')).toHaveCount(10)
})
