import { test, expect } from '@playwright/test'

for (const width of [375,1440]) {
  test('door opens, reveals clickable news and reverses at '+width, async ({page}) => {
    await page.setViewportSize({width,height:812})
    await page.goto('/?homeStyle=classic')
    const hero = page.locator('.ocean-hero')
    const angle = () => hero.evaluate(el => parseFloat(getComputedStyle(el).getPropertyValue('--swing')))
    const seek = (f: number) => page.evaluate(p => scrollTo({top:innerHeight*p,behavior:'instant'}),f)
    await expect.poll(angle).toBe(0)
    await seek(.4)
    await expect.poll(angle).toBeGreaterThan(.2)
    const mid = await angle()
    expect(mid).toBeLessThan(.95)
    await seek(.78)
    await expect.poll(angle).toBe(1)
    await seek(.4)
    await expect.poll(angle).toBe(mid)
    await seek(0)
    await expect.poll(angle).toBe(0)
    await page.getByRole('link',{name:'Scroll to the briefing'}).click()
    await expect(hero).toBeHidden()
    await page.locator('#briefing a[href="/news"]').click()
    await expect(page).toHaveURL(/\/news$/)
    if (width < 640) {
      await page.getByRole('combobox',{name:'Categories'}).click()
      await page.getByRole('option',{name:'Research'}).click()
      await expect(page.getByRole('combobox',{name:'Categories'})).toContainText('Research')
    }
  })
}

test('reduced motion goes straight to briefing and preferences support keyboard', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/?homeStyle=classic')
  const theme = page.getByRole('combobox',{name:'Appearance'})
  await theme.press('ArrowDown')
  await theme.press('End')
  await theme.press('Enter')
  await expect(page.locator('html')).toHaveAttribute('data-theme','dark')
  await theme.press('Space')
  await theme.press('Escape')
  await expect(theme).toHaveAttribute('aria-expanded','false')
  await expect(page.locator('.door-opening')).toBeHidden()
  expect(await page.locator('#briefing').evaluate(e => e.getBoundingClientRect().top)).toBe(844)
})

test('archived papers hydrate cleanly before returning to the ocean',async({page})=>{
  const errors:string[]=[]
  page.on('console',message=>{
    if(message.type()==='error' && /hydrat/i.test(message.text())) errors.push(message.text())
  })
  for(const id of [3,5,9,10]) {
    await page.goto('/experiments/exp'+id)
    await expect(page.locator('.dp-paper')).toBeVisible()
    await page.getByRole('combobox',{name:'Language'}).click()
    await page.keyboard.press('Escape')
  }
  await page.goto('/?homeStyle=classic')
  await expect(page.locator('.ocean-hero')).toBeVisible()
  expect(errors).toEqual([])
})
