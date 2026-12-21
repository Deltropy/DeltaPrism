import { test,expect } from '@playwright/test'

test('minimal tiles have a full-width lead, paired desktop products and single-column mobile links',async({page})=>{
  await page.goto('/?homeStyle=tiles')
  const rows=page.locator('.tile-product')
  await expect(rows).toHaveCount(5)
  await expect(page.locator('.tile-new')).toHaveCount(1)
  await expect(page.locator('.tile-product[data-slug=argus] .tile-new')).toHaveText('New')
  const box=async(i:number)=>(await rows.nth(i).boundingBox())!
  expect((await box(0)).width).toBeGreaterThan(2*(await box(1)).width)
  expect((await box(1)).y).toBe((await box(2)).y)
  await expect(page.locator('.ocean-hero')).toHaveCount(0)
  await expect(page.locator('.tile-brand h1')).toHaveText('Deltropy')
  await expect(page.locator('#briefing a[href^="/news/"]').first()).toBeVisible()
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.setViewportSize({width:390,height:844})
  expect((await box(1)).y).toBeLessThan((await box(2)).y)
  expect(await page.evaluate(()=>document.body.scrollWidth)).toBe(390)
  await rows.locator('a[href="/product/argus"]').click()
  await expect(page.locator('h1')).toHaveText('Argus')
  await page.goto('/?homeStyle=classic')
  await expect(page.locator('.ocean-hero')).toBeVisible()
  await expect(page.locator('.tile-product')).toHaveCount(0)
})

test('the new product caption follows all site languages without shifting paired titles',async({page})=>{
  await page.goto('/?homeStyle=tiles')
  const labels={en:'New','zh-CN':'新','zh-TW':'新',ja:'新登場',de:'Neu',fr:'Nouveau',es:'Nuevo'}
  for(const [locale,text] of Object.entries(labels)){
    await page.evaluate(lang=>localStorage.setItem('delta.language',lang),locale)
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('lang',locale)
    await expect(page.locator('.tile-new')).toHaveText(text)
    const titles=page.locator('.tile-product h2')
    const y=async(i:number)=>(await titles.nth(i).boundingBox())!.y
    expect(await y(1)).toBe(await y(2))
  }
  const lightColor=await page.locator('.tile-product[data-slug=argus]').evaluate(el=>getComputedStyle(el).color)
  await page.evaluate(()=>localStorage.setItem('delta.theme','dark'))
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
  const darkColor=await page.locator('.tile-product[data-slug=argus]').evaluate(el=>getComputedStyle(el).color)
  expect(darkColor).not.toBe(lightColor)
  await page.goto('/products')
  await expect(page.locator('.dp-new-mark')).toHaveCount(1)
})
