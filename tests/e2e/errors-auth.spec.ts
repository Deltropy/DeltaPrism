import { expect, test } from '@playwright/test'

test('unknown pages render the branded 404 with a 404 status', async ({ page }) => {
  const response = await page.goto('/this-page-does-not-exist')
  expect(response?.status()).toBe(404)
  await expect(page.locator('.dp-error')).toBeVisible()
  await expect(page.locator('.dp-error-code')).toHaveText('404')
  await expect(page.locator('.dp-error h1')).toHaveText('Page not found')
  await expect(page.getByRole('link', { name: 'Back home' })).toBeVisible()
  await page.getByRole('combobox', { name: 'Language' }).click()
  await page.getByRole('option', { name: '简体中文' }).click()
  await expect(page.locator('.dp-error h1')).toHaveText('页面不存在')
})

test('missing articles and preset pages render the 404 page', async ({ page }) => {
  for (const path of ['/news/no-such-article-xyz', '/developers/no-such-guide-xyz']) {
    const response = await page.goto(path)
    expect(response?.status()).toBe(404)
    await expect(page.locator('.dp-error-code')).toHaveText('404')
    await expect(page.locator('.dp-error h1')).toHaveText('Page not found')
  }
})

test('static gateway error pages are available', async ({ request }) => {
  for (const [code, heading] of [['500', 'Something went wrong'], ['502', 'Bad gateway'], ['503', 'Service unavailable'], ['504', 'Gateway timeout']]) {
    const response = await request.get(`/${code}.html`)
    expect(response.status()).toBe(200)
    const html = await response.text()
    expect(html).toContain(`Error ${code}`)
    expect(html).toContain(heading)
  }
})

test('admin login offers a 30-day stay signed in option', async ({ page, request }) => {
  // A fresh database has no accounts yet; create the first administrator so the login view renders.
  await request.post('/api/users/first-register', {
    data: { email: 'e2e-admin@example.com', password: 'e2e-password-123', name: 'E2E Admin' },
  })
  expect((await request.get('/admin/login')).status()).toBe(404)
  await page.goto('/console/login')
  await expect(page.locator('form').first()).toBeVisible()
  const email = page.locator('input[type=email], input[name=email]').first()
  await expect(email).toBeVisible()
  const remember = page.locator('input[name=remember]')
  await expect(remember).toBeVisible()
  await expect(remember).not.toBeChecked()
  await expect(page.getByText(/Keep me signed in \(30 days\)|保持登录状态（30 天）/)).toBeVisible()
  await expect(page.locator('button[type=submit]')).toBeVisible()
})

test('admin login endpoint validates requests', async ({ request }) => {
  const missing = await request.post('/api/admin-login', { data: {} })
  expect(missing.status()).toBe(400)
  expect((await missing.json()).message).toContain('Enter your email and password')
  const wrong = await request.post('/api/admin-login', {
    data: { email: 'nobody@example.com', password: 'wrong-password', remember: true },
  })
  expect(wrong.status()).toBe(401)
  expect((await wrong.json()).message).toContain('Incorrect email or password')
  const crossSite = await request.post('/api/admin-login', {
    headers: { 'sec-fetch-site': 'cross-site' },
    data: { email: 'nobody@example.com', password: 'wrong-password' },
  })
  expect(crossSite.status()).toBe(403)
})

test('subscribe endpoint rejects malformed addresses before touching mail', async ({ request }) => {
  const invalid = await request.post('/api/subscribe', { data: { email: 'not-an-email' } })
  expect(invalid.status()).toBe(400)
  expect((await invalid.json()).error).toBe('invalid')
})

test('MCP endpoints require an administrator API key', async ({ request }) => {
  const accept = { accept: 'application/json, text/event-stream' }
  const rpc = { jsonrpc: '2.0', id: 1, method: 'tools/list' }
  const missing = await request.post('/api/mcp', { headers: accept, data: rpc })
  expect(missing.status()).toBe(401)
  expect((await missing.json()).error).toBe('unauthorized')
  const wrong = await request.post('/api/mcp', {
    headers: { ...accept, authorization: 'Bearer invalid-key' }, data: rpc,
  })
  expect(wrong.status()).toBe(401)
  expect((await wrong.json()).error).toBe('invalid_api_key')
  expect((await request.get('/api/mcp/sse')).status()).toBe(401)
  expect((await request.post('/api/mcp/messages?sessionId=missing', { data: rpc })).status()).toBe(401)
})

test('media uploads require staff authentication', async ({ request }) => {
  const response = await request.post('/api/media', {
    multipart: { file: { name: 'note.md', mimeType: 'text/markdown', buffer: Buffer.from('# Note') } },
  })
  expect(response.status()).toBe(403)
})
