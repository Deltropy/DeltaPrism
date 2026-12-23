import { expect, test } from '@playwright/test'

for (const width of [390, 1440]) {
  test(`transparent header, menus and reversible helix at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/?homeStyle=classic')
    const header = page.locator('.dp-header')
    const glass = () => header.evaluate(el => getComputedStyle(el, '::before').opacity)
    await expect.poll(glass).toBe('0')
    await expect(page.locator('.ocean-hero')).toHaveCSS('min-height', '844px')
    const mobile = width < 768
    const menu = header.getByRole('button', { name: mobile ? 'Menu' : 'Products' })
    if (mobile) await menu.click()
    else await menu.hover()
    await expect(header.locator('a[href="/products"]:visible')).toBeVisible()
    if (mobile) await menu.click()
    else await page.mouse.move(1, 200)
    await expect(header.locator('a[href="/products"]:visible')).toHaveCount(0)

    await expect(page.locator('[data-drift-stage]')).toHaveCount(0)
    await page.goto('/product/deltarag')
    const stage = page.locator('[data-drift-stage]')
    const stat = stage.locator('[data-drift-value]')
    await expect.poll(() => stage.evaluate(el => el.style.getPropertyValue('--p'))).not.toBe('')
    const seek = (p: number) => stage.evaluate((el, fraction) => {
      const pin = el.firstElementChild as HTMLElement
      const start = scrollY + el.getBoundingClientRect().top - parseFloat(getComputedStyle(pin).top)
      scrollTo({ top: start + (el.getBoundingClientRect().height - pin.offsetHeight) * fraction, behavior: 'instant' })
    }, p)
    await seek(.41)
    await expect.poll(async () => parseFloat(await stat.innerText())).toBeCloseTo(48.22, 0)
    await expect.poll(glass).toBe('1')
    expect(await stage.locator('canvas').evaluate(el => el.clientWidth)).toBe(width)
    const snapshot = () => stage.locator('canvas').evaluate(el => {
      if (!(el instanceof HTMLCanvasElement)) throw new Error('Missing helix canvas')
      return el.toDataURL()
    })
    const midpoint = await stat.innerText()
    const drawing = await snapshot()
    await page.mouse.move(width * .6, 340, { steps: 12 })
    expect(await stat.innerText()).toBe(midpoint)
    expect(await snapshot() === drawing).toBe(true)
    await seek(.97)
    await expect(stat).toHaveText('96.44%')
    await seek(.41)
    await expect(stat).toHaveText(midpoint)
    await seek(0)
    await expect(stat).toHaveText('0.00%')
  })
}

test('reduced motion presents the final result', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/product/deltarag')
  await expect(page.locator('[data-drift-value]')).toHaveText('96.44%')
  await expect(page.locator('[data-drift-stage] .sticky')).toHaveCSS('position', 'relative')
})
