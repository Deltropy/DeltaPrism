import { test, expect } from '@playwright/test'

const products = [
  ['/products/cli', 'DeltaRAG-CLI', 'cli'],
  ['/product/argus', 'Argus', 'argus'],
  ['/product/deltaseed', 'DeltaSeed', 'seed'],
  ['/product/deltaprism', 'DeltaPrism', 'prism'],
] as const

test('centered menu, connected panel and keyboard navigation', async ({page}) => {
  await page.goto('/')
  const nav = page.locator('header nav')
  const box = await nav.boundingBox()
  expect(Math.abs(box!.x + box!.width / 2 - 720)).toBeLessThan(2)
  const button = nav.getByRole('button', {name:'Products'})
  await button.hover()
  const panel = nav.locator('.dp-panel')
  await expect(panel).toHaveCSS('width','1440px')
  await expect(panel).not.toContainText('pip install')
  await expect(panel.getByText('DeltaRAG Studio',{exact:true})).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await button.press('ArrowDown')
  await expect(panel.locator('a').first()).toBeFocused()
  await panel.getByText('DeltaSeed',{exact:true}).click()
  await expect(page).toHaveURL(/product\/deltaseed$/, { timeout: 20000 })
  await expect(panel).toHaveCount(0)
})

for (const [path, title, scene] of products) {
  test(`${title} has its own interactive tour`, async ({page}) => {
    await page.goto(path)
    await expect(page.locator('h1')).toHaveText(title)
    await expect(page.locator('main a[href^="/experiments"]')).toHaveCount(0)
    const tour = page.locator(`[data-product="${scene}"]`)
    const body = tour.locator('[aria-live]')
    const original = await body.innerText()
    const art = tour.locator('.dp-stage')
    const before = await art.screenshot()
    await tour.locator('button[aria-pressed]').nth(1).click()
    await expect(body).not.toHaveText(original)
    await expect.poll(async () => !(await art.screenshot()).equals(before)).toBe(true)
    await page.setViewportSize({width: 375, height: 812})
    await page.getByRole('combobox',{name:'Language'}).click()
    await page.getByRole('option',{name:'简体中文'}).click()
    await tour.locator('button[aria-pressed]').last().click()
    await tour.getByRole('button', { name:'重新查看' }).click()
    await expect(tour.locator('button[aria-pressed]').first()).toHaveAttribute('aria-pressed','true')
    expect(await page.evaluate(() => document.body.scrollWidth)).toBe(375)
  })
}

test('DeltaPrism product page shows the latest release notes', async ({page}) => {
  await page.goto('/product/deltaprism')
  const changelog = page.locator('#changelog')
  await expect(changelog).toBeVisible()
  await expect(changelog.getByRole('heading', {level: 2, name: 'Changelog', exact: true})).toBeVisible()
  await expect(changelog).toContainText('v0.1.8')
  await expect(changelog).toContainText('Argus product showcase')
  await expect(changelog.getByRole('link', {name: 'View all versions'})).toHaveAttribute(
    'href',
    'https://github.com/Deltropy/DeltaPrism/blob/main/CHANGELOG.md',
  )
})

test('the previous workspace route opens the unified product', async ({page}) => {
  await page.goto('/products/studio')
  await expect(page).toHaveURL(/\/product\/deltarag$/)
  await expect(page.getByRole('heading', {level:1})).toHaveText('DeltaRAG Studio')
  await expect(page.locator('#studio-workspace button[aria-pressed]')).toHaveCount(3)
})
