import {test,expect} from '@playwright/test'

test('appearance editor previews order and colors without saving changes to the shared site',async({page})=>{
  const data={email:'e2e-admin@example.com',password:'e2e-password-123',name:'E2E Admin'}
  await page.request.post('/api/users/first-register',{data})
  expect((await page.request.post('/api/admin-login',{data})).ok()).toBe(true)
  await page.route('**/api/console/settings',async route=>{
    if(route.request().method()==='PATCH')return route.fulfill({json:{ok:true}})
    const response=await route.fetch()
    const result=await response.json()
    await route.fulfill({response,json:{...result,site:{...result.site,homeStyle:'tiles',appearance:null}}})
  })
  await page.goto('/console/settings')
  const button=(name:string)=>page.getByRole('button',{name,exact:true})
  await button('Editorial serif').click()
  await button('Pine').click()
  await button('Solid').click()
  await button('Compact').click()
  await button('Move up Brand').click()
  await expect(button('Move up Brand')).toBeDisabled()
  await page.setViewportSize({width:390,height:844})
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  const save=page.waitForRequest(req=>req.url().endsWith('/api/console/settings')&&req.method()==='PATCH')
  await button('Save site settings').click()
  expect((await save).postDataJSON().site).toMatchObject({
    lightAccent:'#086859',darkAccent:'#74d7ba',
    appearance:{font:'editorial',header:'solid',footer:'compact',tiles:['brand','products','news','research','subscribe']},
  })
})

test('public navigation does not advertise retired admin routes',async({page})=>{
  for(const path of ['/','/?homeStyle=classic','/news','/products/cli','/product/deltaprism']){
    await page.goto(path)
    await expect(page.locator('a[href="/admin"],a[href^="/admin/"],a[href^="/admin?"],a[href^="/admin#"]')).toHaveCount(0)
    await expect(page.locator('footer a[href="/console"]').first()).toBeAttached()
  }
})
