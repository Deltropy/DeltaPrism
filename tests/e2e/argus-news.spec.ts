import { test, expect, type Page } from '@playwright/test'

async function scrollStory(page: Page, fraction: number) {
  await page.locator('#scan').evaluate((node, value) => {
    const height = node.getBoundingClientRect().height - node.firstElementChild!.clientHeight
    window.scrollTo({top: scrollY + node.getBoundingClientRect().top - 54 + height * value, behavior:'instant'})
  }, fraction)
}

test('Argus scrolls from the question through sources to a verifiable record', async ({page}) => {
  await page.goto('/organization')
  await page.locator('main a[href="/product/argus"]').click()
  await expect(page.locator('h1')).toHaveText('Argus')
  await expect(page.locator('main a[href^="/experiments"]')).toHaveCount(0)
  const demo = page.locator('#scan')
  await demo.locator('#argus-question').fill('How can I get an internship in 30 days?')
  await demo.getByRole('button', { name: 'Start research' }).click()
  await expect(demo.locator('.argus-tree')).toContainText('Employer requirements')
  await scrollStory(page, .39)
  await expect(demo.locator('.argus-pointer')).toBeVisible()
  const first = await demo.locator('.argus-pointer').boundingBox()
  await scrollStory(page, .58)
  await expect(demo.locator('[data-captured=true]')).toHaveCount(6)
  expect((await demo.locator('.argus-pointer').boundingBox())!.y).toBeGreaterThan(first!.y)
  await scrollStory(page,.79)
  await expect(demo.locator('.argus-merge')).toContainText('Direct application')
  await scrollStory(page,.99)
  await expect(demo.locator('.argus-record')).toContainText('Exclude for now')
  await page.setViewportSize({width:375,height:812})
  await page.getByRole('combobox',{name:'Language'}).click()
  await page.getByRole('option',{name:'简体中文'}).click()
  await scrollStory(page,.47)
  await expect(demo).toContainText('跨平台追踪')
  await scrollStory(page,0)
  await expect(demo.locator('#argus-question')).toHaveValue(/internship/)
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(375)
  await page.locator('a[href="/developers/argus"]').first().click()
  await expect(page.locator('article')).toContainText('onboard-project')
})

const origins = [
  ['/', '#briefing a[href^="/news/"]'],
  ['/news', 'main a[href^="/news/"]:has(h3)'],
  ['/news?category=product','main a[href^="/news/"]:has(h2)'],
  ['/news/archive', 'main a[href^="/news/"]:not([href^="/news/tag/"]):not([href^="/news/series/"])'],
  ['/news/tag/Argus', 'main a[href^="/news/"]:not([href="/news/archive"])'],
  ['/news/argus-dual-loop', 'article a[href^="/news/"]:has(h3)'],
  ['/news/introducing-argus', '.dp-paper a[href^="/news/"]'],
  ['/organization/graph?focus=introducing-argus', '.kg-read'],
  ['/products', 'main a[href^="/news/"]'],
  ['/organization', 'search'],
]

for (const [origin, selector] of origins) {
  test('article skeleton precedes the response from ' + origin, async ({ page }) => {
    test.setTimeout(90000)
    await page.goto(origin, { waitUntil: 'networkidle' })
    let link = page.locator(selector).first()
    if (selector === 'search') {
      await page.getByRole('button',{name:'Search',exact:true}).first().click()
      await page.locator('[role=dialog] input').fill('Argus')
      link = page.locator('[role=dialog] button').filter({ hasText:'Introducing Argus' }).first()
    }
    await expect(link).toBeVisible()
    const href = selector === 'search' ? '/news/introducing-argus' : (await link.getAttribute('href'))!.split('#')[0]
    let release!: () => void
    const gate = new Promise<void>(resolve => { release = resolve })
    await page.route('**' + href + '*', async route => {
      if (route.request().headers()['rsc']) await gate
      await route.continue()
    })
    try {
      await link.click()
      await expect(page.locator('[data-article-pending] .dp-placeholder')).toBeVisible({timeout:2500})
    } finally { release() }
    await expect.poll(() => new URL(page.url()).pathname, { timeout: 60000 }).toBe(href)
    await expect(page.locator('article h1')).toBeVisible({ timeout: 30000 })
    await expect(page.locator('.dp-placeholder')).toHaveCount(0)
    await expect(page.locator('.dp-paper p').first()).toBeVisible()
  })
}

test('subscription preferences open in a modal after a new subscribe and stay closed on duplicates', async ({page}) => {
  const expected = { categories:['research'], featuredOnly:true, locale:'zh-CN' }
  const mockKey = '7.' + 'a'.repeat(64)
  await page.route('**/api/subscribe', async route => {
    const body = route.request().postDataJSON()
    if (body?.email === 'dup@example.invalid') {
      return route.fulfill({ status: 409, json: { error: 'already_subscribed' } })
    }
    return route.fulfill({ json: { ok: true, key: mockKey } })
  })
  await page.route('**/api/subscribe/preferences', route =>
    route.fulfill({ json: route.request().postDataJSON().preferences || expected }))

  await page.goto('/news')
  const band = page.locator('section[aria-label="Subscribe"]')

  // Duplicate email shows inline notice and does NOT open preferences modal
  await band.locator('input[type=email]').fill('dup@example.invalid')
  await band.locator('button[type=submit]').click()
  await expect(band.getByRole('alert')).toContainText('Already subscribed')
  await expect(page.getByRole('dialog')).toHaveCount(0)

  // New email opens preferences modal automatically
  await band.locator('input[type=email]').fill('reader@example.invalid')
  const subReq = page.waitForRequest('**/api/subscribe')
  await band.locator('button[type=submit]').click()
  expect((await subReq).postDataJSON().email).toBe('reader@example.invalid')

  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  for (const label of ['Product','Organization','Science','Publication']) {
    await dialog.getByLabel(label,{exact:true}).uncheck()
  }
  await dialog.getByLabel(/Only featured/).check()
  await dialog.locator('select').selectOption('zh-CN')
  const modalSave = page.waitForRequest('**/api/subscribe/preferences')
  await dialog.getByRole('button',{name:'Save preferences'}).click()
  expect((await modalSave).postDataJSON()).toEqual({ key: mockKey, preferences: expected })
  await expect(dialog).toHaveCount(0)
  await expect(band.getByRole('status')).toContainText('Subscribed')

  // Direct email management page also still works
  await page.goto('/subscription#test')
  await expect(page.getByLabel('Research',{exact:true})).toBeChecked()
  await page.getByLabel(/Only featured/).uncheck()
  const save = page.waitForRequest('**/api/subscribe/preferences')
  await page.getByRole('button',{name:'Save preferences'}).click()
  expect((await save).postDataJSON().preferences).toEqual({...expected,featuredOnly:false})
  await expect(page.getByRole('status')).toContainText('Saved.')
})

test('news only requests the CMS after the admin link is clicked', async ({page}) => {
  const calls: string[] = []
  await page.route('**/console/posts*', route => {
    calls.push(route.request().url())
    return route.fulfill({ contentType:'text/html', body:'Console request' })
  })
  await page.goto('/news')
  await page.waitForLoadState('networkidle')
  expect(calls).toHaveLength(0)
  const admin = page.locator('main a[href="/console/posts"]')
  await admin.click()
  await expect.poll(() => calls.length).toBeGreaterThan(0)
})

test('Argus radar, source map and examples also work with reduced motion', async ({page}) => {
  await page.emulateMedia({ colorScheme:'dark', reducedMotion:'reduce' })
  await page.setViewportSize({width:375,height:812})
  await page.goto('/product/argus')
  await expect(page.locator('.argus-radar canvas')).toBeVisible()
  await expect(page.locator('[data-signal]')).toHaveCount(8)
  await expect(page.locator('[data-signal]').first()).toHaveCSS('opacity','1')
  await scrollStory(page,.21)
  await expect(page.locator('.argus-limb b')).toHaveCount(5)
  await expect(page.locator('.argus-limb span')).toHaveCount(10)
  await scrollStory(page,.79)
  await expect(page.locator('.argus-merge mark')).toHaveCSS('background-size','100% 100%')
  await page.getByRole('button',{name:'Unspecified'}).click()
  await expect(page.locator('#architecture')).toContainText('eligibility is still unclear')
  await page.getByRole('button',{name:'Unavailable',exact:true}).click()
  await expect(page.locator('#architecture')).toContainText('last saved version')
  expect(await page.evaluate(() => document.body.scrollWidth)).toBe(375)
})

test('the category lead link is already filtered in the server HTML',async({page})=>{
  const response=await page.goto('/news?category=product')
  const html=await response!.text()
  const lead=await page.evaluate(source=>new DOMParser().parseFromString(source,'text/html')
    .querySelector('main a[href^="/news/"]:has(h2)')?.getAttribute('href'),html)
  expect(lead).toBe('/news/deltaprism-from-0-1-to-0-2')
  await expect(page.locator('main a[href^="/news/"]:has(h2)').first()).toHaveAttribute('href',lead!)
})
