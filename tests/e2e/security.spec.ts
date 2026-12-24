import { test,expect } from '@playwright/test'
import { TOTP } from 'otpauth'
import { randomUUID } from 'node:crypto'

test('administrator binds a factor, recovers once, issues and revokes a scoped PAT',async({page,request})=>{
  const admin={email:'e2e-admin@example.com',password:'e2e-password-123',name:'E2E Admin'}
  await request.post('/api/users/first-register',{data:admin})
  expect((await request.post('/api/admin-login',{data:admin})).ok()).toBe(true)
  const data={email:randomUUID()+'@example.com',name:'Security QA',password:randomUUID(),role:'admin',approvalStatus:'approved'}
  const created=await request.post('/api/users',{data})
  expect(created.ok()).toBe(true)
  const {doc}=await created.json()
  try{
    const login=(code?:string)=>page.request.post('/api/admin-login',{data:{email:data.email,password:data.password,code}})
    expect((await login()).ok()).toBe(true)
    await page.goto('/console/security')
    const main=page.locator('main').first()
    const click=(name:string)=>main.getByRole('button',{name,exact:true}).click()
    await click('Set up 2FA')
    await main.getByLabel('Current password').fill(data.password)
    await click('Generate QR code')
    const secret=await main.locator('code').innerText()
    const code=new TOTP({secret}).generate()
    await main.getByLabel('Six-digit code').fill(code)
    await click('Verify and enable')
    const codes=(await main.locator('pre').innerText()).trim().split('\n')
    expect(codes.length).toBe(10)
    await click('Saved securely')
    expect((await login()).status()).toBe(401)
    expect((await login(code)).status()).toBe(401)
    expect((await login(codes[0])).ok()).toBe(true)
    expect((await login(codes[0])).status()).toBe(401)
    await main.getByRole('tab',{name:/Tokens/}).click()
    await click('New token')
    await main.getByLabel('Token name').fill('Read QA')
    await main.getByLabel('Current password').fill(data.password)
    await main.getByLabel('Fresh authenticator or recovery code').fill(codes[1])
    await click('Generate token')
    const token=await main.locator('pre').innerText()
    await click('Saved securely')
    const headers={authorization:'Bearer '+token}
    expect((await request.get('/api/console/posts',{headers})).status()).toBe(200)
    expect((await request.post('/api/console/moments',{headers,data:{}})).status()).toBe(403)
    expect((await request.get('/api/console/security',{headers})).status()).toBe(403)
    const rpc=await request.post('/api/mcp',{headers:{...headers,accept:'application/json, text/event-stream'},
      data:{jsonrpc:'2.0',id:1,method:'tools/list',params:{}}})
    const names=(await rpc.json()).result.tools.map((tool:{name:string})=>tool.name)
    expect(names).toContain('posts_get')
    expect(names).not.toContain('posts_delete')
    expect(names).not.toContain('webhooks_list')
    await click('Revoke')
    await page.getByRole('button',{name:'Revoke',exact:true}).last().click()
    await expect(main.getByText(/Read only · Revoked/)).toBeVisible()
    expect((await request.get('/api/console/posts',{headers})).status()).toBe(401)
    await main.getByRole('tab',{name:'Audit log'}).click()
    await expect(main.getByText('pat.revoke').first()).toBeVisible()
    expect((await main.innerText()).includes(token)).toBe(false)
  }finally{
    expect((await request.delete('/api/users/'+doc.id)).ok()).toBe(true)
  }
})
