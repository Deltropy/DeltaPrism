import { expect, test } from '@playwright/test'

const ADMIN_EMAIL = 'e2e-admin@example.com'
const ADMIN_PASS = 'e2e-password-123'

test.describe('Modern Console (/console)', () => {
  test('unauthenticated requests redirect to /console/login and reject console APIs', async ({ page, request }) => {
    await page.goto('/console')
    await expect(page).toHaveURL(/\/console\/login/)
    await expect(page.locator('input[type="email"]')).toBeVisible()
    await expect(page.locator('input[type="password"]')).toBeVisible()

    for (const api of ['/api/console/posts', '/api/console/moments', '/api/console/products', '/api/console/settings']) {
      const res = await request.get(api)
      expect(res.status()).toBe(401)
    }
  })

  test('authenticated administrator can sign in and use all Phase 1-3 console workspaces', async ({ page, request }) => {
    // Ensure admin exists (idempotent if errors-auth already created it)
    await request.post('/api/users/first-register', {
      data: { email: ADMIN_EMAIL, password: ADMIN_PASS, name: 'E2E Admin' },
    })

    const errors: string[] = []
    page.on('pageerror', (err) => errors.push(err.message))
    page.on('response', (res) => {
      if (res.status() >= 400) errors.push(`HTTP ${res.status()} ${res.url()}`)
    })
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text())
    })

    await page.goto('/console/login')
    await page.locator('input[type="email"]').fill(ADMIN_EMAIL)
    await page.locator('input[type="password"]').fill(ADMIN_PASS)
    await page.locator('button[type="submit"]').click()

    await expect(page).toHaveURL(/\/console$/)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()

    // Navigate through every Phase 1-3 module
    const routes = [
      '/console/posts',
      '/console/posts/new',
      '/console/moments',
      '/console/products',
      '/console/media',
      '/console/audience',
      '/console/integrations',
      '/console/settings',
    ]

    for (const route of routes) {
      await page.goto(route, { waitUntil: 'networkidle' })
      await expect(page).toHaveURL(new RegExp(`${route.replace(/\//g, '\\/')}$`))
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    }

    // Verify ⌘K Command Palette opens and closes cleanly
    await page.keyboard.press('Meta+k')
    const paletteDialog = page.getByRole('dialog')
    if (!(await paletteDialog.isVisible())) {
      await page.keyboard.press('Control+k')
    }
    await expect(paletteDialog).toBeVisible()
    await expect(paletteDialog.locator('input')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(paletteDialog).not.toBeVisible()

    // Verify no runtime console or page errors occurred
    expect(errors).toEqual([])
  })
})
