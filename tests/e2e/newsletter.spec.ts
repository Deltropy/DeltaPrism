import { test,expect } from '@playwright/test'

test('Console keeps bulk lists, issue history and schema forms within the workspace',async({page,request})=>{
  expect((await request.get('/api/console/newsletter')).status()).toBe(401)
  expect((await request.post('/api/console/bulk',{data:{}})).status()).toBe(401)
  const data={email:'e2e-admin@example.com',password:'e2e-password-123',name:'E2E Admin'}
  await page.request.post('/api/users/first-register',{data})
  expect((await page.request.post('/api/admin-login',{data})).ok()).toBe(true)
  await page.goto('/console/newsletter')
  await page.getByRole('tab',{name:/Groups|订阅分组/}).click()
  await expect(page.getByPlaceholder(/Group name|分组名称/)).toBeVisible()
  await page.getByRole('tab',{name:/History|投递历史/}).click()
  await expect(page.getByPlaceholder(/Email subject|邮件主题/)).toBeHidden()
  await page.goto('/console/library/posts')
  const main=page.locator('main').first()
  await main.getByRole('button',{name:/Select page|选择本页/}).click()
  await expect(main.getByRole('button',{name:/Apply|应用/})).toBeVisible()
  await main.getByRole('link',{name:/Fields & versions|字段与版本/}).first().click()
  await expect(page.locator('.console-form:visible')).toBeVisible()
  await expect(page.locator('a[href="/console/library"]').first()).toBeVisible()
  await expect(page.locator('a[href^="/admin"],a[href^="/console/records"]')).toHaveCount(0)
  await page.locator('.console-form a[href$="/versions"]').first().click()
  await expect(page).toHaveURL(/\/versions/)
})
