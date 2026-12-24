import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

const { version } = JSON.parse(readFileSync(new URL('../../package.json', import.meta.url), 'utf8')) as { version: string }

test('footer credit shows the release version and links to the repository', async ({page}) => {
  await page.goto('/')
  const credit = page.locator('footer').getByRole('link', {name: `DeltaPrism v${version}`})
  await expect(credit).toHaveAttribute('href', 'https://github.com/Deltropy/DeltaPrism')
  await expect(page.locator('footer')).toContainText(`Powered by DeltaPrism v${version}`)
})

test('header links to the organization and product sources', async ({page}) => {
  for (const [path, repo] of [
    ['/',''], ['/product/deltarag','/DeltaRAG-Studio'], ['/products/cli','/DeltaRAG-Studio'],
    ['/product/deltaseed','/DeltaSeed'], ['/product/deltaprism','/DeltaPrism'],
  ]) {
    await page.goto(path)
    await expect(page.locator('header a[aria-label=GitHub]')).toHaveAttribute('href','https://github.com/Deltropy'+repo)
  }
})

test('localized ocean copy and navigation remain readable while opening', async ({page}) => {
  await page.goto('/?homeStyle=classic')
  await page.getByRole('combobox',{name:'Language'}).click()
  await page.getByRole('listbox',{name:'Language'}).getByRole('option',{name:'简体中文'}).click()
  await expect(page.locator('.ocean-hero p').first()).toHaveText('为不断演变的世界而构建。')
  await page.evaluate(()=>scrollTo({top:300,behavior:'instant'}))
  await expect.poll(()=>page.locator('.dp-header').evaluate(e=>getComputedStyle(e,'::before').opacity)).toBe('0')
})

test('product playgrounds respond to edits', async ({page}) => {
  await page.goto('/products/cli')
  await page.getByRole('searchbox').fill('retry')
  await expect(page.locator('.dp-play')).toContainText('client.md')
  await expect(page.locator('.dp-play')).not.toContainText('lease.md')
  await page.goto('/product/deltaseed')
  await page.locator('.dp-play').getByRole('button',{name:'Engineering'}).click()
  await page.getByLabel('Allow editing').check()
  await expect(page.locator('.dp-play [aria-live] > div').last()).toContainText('Read and write')
  await page.goto('/product/deltaprism')
  const draft=page.locator('.prism-draft')
  await expect(draft.getByRole('textbox',{name:'Article body'})).toBeVisible()
  await expect(draft.locator('textarea')).toHaveCount(0)
  await draft.getByRole('button',{name:'Markdown',exact:true}).click()
  await draft.locator('textarea').fill('**Example** $x^2$\n\n```mermaid\nflowchart LR\n A --> B\n```')
  await draft.getByRole('button',{name:'Write',exact:true}).click()
  await expect(draft.locator('.studio-prose strong')).toHaveText('Example')
  await expect(draft.locator('.studio-prose .katex')).toBeVisible()
  await draft.getByRole('button',{name:'Preview',exact:true}).click()
  await expect(draft.locator('.prism-reading strong')).toHaveText('Example')
  await expect(draft.locator('.prism-reading .katex')).toBeVisible()
  await expect.poll(()=>draft.locator('.prism-reading img.dp-diagram').evaluate(e => (e as HTMLImageElement).naturalWidth),{timeout:15000}).toBeGreaterThan(0)
})

test('Prism screenshots, comparison and animated article results', async ({page}) => {
  await page.goto('/product/deltaprism')
  await page.locator('.prism-stage .prism-shot').click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  const slider = page.locator('.prism-compare input')
  await slider.press('Home')
  await expect(slider).toHaveValue('0')
  await expect(page.locator('[data-result-bars]')).toContainText('English')
  await expect(page.locator('main table tbody tr').first()).toBeVisible()
  const draft=page.locator('.prism-draft')
  await draft.getByRole('button',{name:'Edit data'}).click()
  await expect(draft.locator('pre:visible')).toContainText('English')
  await draft.getByRole('button',{name:'Done'}).click()
  await expect(draft.locator('pre:visible')).toHaveCount(0)
  await draft.locator('.studio-prose h2').click()
  await page.keyboard.press('End')
  await draft.getByRole('button',{name:'Mermaid',exact:true}).click()
  await expect(draft.locator('pre:visible')).toContainText('flowchart LR')
  await draft.getByRole('button',{name:'Done'}).click()
  await expect(draft.locator('.studio-prose img.dp-diagram')).toBeVisible()
  await draft.getByRole('button',{name:'Markdown',exact:true}).click()
  await page.locator('textarea[aria-label="Markdown"]').fill('```metrics\n[{"label":"Overflow","value":200}]\n```')
  await draft.getByRole('button',{name:'Write',exact:true}).click()
  await expect(page.getByText('Check metric labels, values and upper bounds.')).toBeVisible()
})

test('DeltaSeed copies the complete manual', async ({page,context,request}) => {
  await context.grantPermissions(['clipboard-write','clipboard-read'])
  await page.goto('/product/deltaseed')
  await page.getByRole('button',{name:'Copy AGENTS.md'}).click()
  await expect(page.getByRole('button',{name:'Copied'}).first()).toBeVisible()
  const file=await request.get('/promo/deltaseed/AGENTS.md')
  expect(await page.evaluate(()=>navigator.clipboard.readText())).toBe(await file.text())
})
