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
  await page.goto('/')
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
  await page.getByLabel('Markdown',{exact:true}).fill('**Example** $x^2$\n\n```mermaid\nflowchart LR\n A --> B\n```')
  await expect(page.locator('.dp-markdown strong')).toHaveText('Example')
  await expect(page.locator('.dp-markdown .katex')).toBeVisible()
  await expect.poll(()=>page.locator('img.dp-diagram').evaluate(e => (e as HTMLImageElement).naturalWidth),{timeout:15000}).toBeGreaterThan(0)
})
