import { expect, test } from 'vitest'
import { defaultProducts, liveProducts, productPath, safeProductLink } from '../../src/lib/products'

test('the preset only supplies the initial product list',()=>{
  expect(liveProducts({},false)).toEqual([])
  expect(liveProducts({},true).find(row=>row.slug==='argus')?.scenes?.map(x=>x.kind))
    .toEqual(['radar','research','evidence','setup'])
  expect(liveProducts({catalogReady:true,products:null},true)).toEqual([])
  expect(liveProducts({catalogReady:true,products:[]},true)).toEqual([])
  expect(defaultProducts().filter(p=>p.isNew).map(p=>p.slug)).toEqual(['argus'])
  const [studio,cli]=defaultProducts()
  const custom={slug:'example',name:'Example',live:true,listed:false}
  expect(liveProducts({products:[custom,{...studio,live:false},cli]},true)).toEqual([custom,cli])
  expect(productPath(cli.slug)).toBe('/products/cli')
  expect(productPath(custom.slug)).toBe('/product/example')
})
test('links on product scenes are limited to site paths, anchors and HTTPS',()=>{
  for(const url of ['//bad.example','javascript:alert(1)','data:text/plain,abc','/\\bad.example']) expect(safeProductLink(url)).toBe('')
  for(const url of ['/news','#scan','https://example.org/docs']) expect(safeProductLink(url)).toBe(url)
})

test('partial settings updates cannot implicitly clear the product list',async()=>{
  const {SiteSettings}=await import('../../src/collections/SiteSettings')
  const before=SiteSettings.hooks!.beforeOperation![0]
  const update=async(data:Record<string,unknown>)=>{
    const args={data}
    await before({operation:'update',args} as never)
    return args.data
  }
  expect(await update({organization:'Example'})).not.toHaveProperty('catalogReady')
  expect(await update({products:[]})).toHaveProperty('catalogReady',true)
  expect(await update({products:defaultProducts()})).toHaveProperty('catalogReady',true)
})
