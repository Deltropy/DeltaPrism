import { test,expect } from '@playwright/test'
import sharp from 'sharp'

test('Console keeps media URLs stable across moves and scans before cleanup',async({page})=>{
  const data={email:'e2e-admin@example.com',password:'e2e-password-123',name:'E2E Admin'}
  await page.request.post('/api/users/first-register',{data})
  expect((await page.request.post('/api/admin-login',{data})).ok()).toBe(true)
  const name='qa-'+crypto.randomUUID()+'.png'
  const buffer=await sharp({create:{width:64,height:48,channels:3,background:'#369'}}).png().toBuffer()
  await page.goto('/console/media')
  const main=page.locator('main')
  const path=main.getByPlaceholder(/Folder path|目录路径/)
  await path.fill('QA/Inbox')
  await main.getByRole('button',{name:/Use for uploads|设为上传目录/}).click()
  const uploaded=page.waitForResponse(r=>r.url().endsWith('/api/media') && r.request().method()==='POST')
  await main.locator('input[type=file]').setInputFiles({name,buffer,mimeType:'image/png'})
  const {doc}=await (await uploaded).json()
  expect(doc.directory).toBe('QA/Inbox')
  for(const format of ['webp','avif']){
    const image=await page.request.get(doc.sizes[format].url)
    expect(image.headers()['content-type']).toContain('image/'+format)
    expect((await sharp(await image.body()).metadata()).width).toBe(64)
  }
  const item=main.getByRole('checkbox',{name,exact:true})
  await item.check()
  await path.fill('QA/Outbox')
  await main.getByRole('button',{name:/Move to folder|移动到目录/}).click()
  await page.getByRole('dialog').getByRole('button',{name:/^Move$|^移动$/}).click()
  await expect(main.getByRole('status')).toContainText(/Succeeded 1|成功 1/)
  await expect(main.getByRole('combobox')).toHaveText('QA/Outbox')
  expect(await (await page.request.get(doc.url)).body()).toEqual(buffer)
  await main.getByRole('button',{name:/Scan references|扫描引用/}).click()
  await expect(main.getByText(/Unused only|仅未引用/)).toBeVisible()
  await item.check()
  await main.getByRole('button',{name:/Delete unused|清理未引用文件/}).click()
  await page.getByRole('dialog').getByRole('button',{name:/^Delete$|确认删除/}).click()
  await expect(item).toHaveCount(0)
  await expect.poll(async()=>(await page.request.get('/api/media/'+doc.id)).status()).toBe(404)
})
