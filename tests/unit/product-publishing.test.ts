import { expect,test } from 'vitest'
import { releasedProducts,stageProducts } from '@/lib/product-publishing'
import { defaultProducts } from '@/lib/products'
import { productFile } from '@/lib/mcp/product-tools'

const original=defaultProducts()[2]
const now=Date.parse('2026-12-21T12:00Z')
const scheduled={...original,name:'New version',publishAt:'2026-12-21T21:00:00+08:00'}

test('schedule treats a timezone offset as an instant and hides an initial release',()=>{
  const rows=stageProducts([scheduled],[],now)
  expect(releasedProducts(rows,now+3599999)).toEqual([])
  expect(releasedProducts(rows,now+3600000)).toEqual([scheduled])
  expect(releasedProducts([{...scheduled,live:false}],now+3600000)).toEqual([])
})
test('rescheduling keeps the old public release and does not nest or expose snapshots',()=>{
  const rows=stageProducts([scheduled],[original],now)
  const edited=stageProducts([{...scheduled,name:'Unreleased'}],rows,now)
  expect(releasedProducts(edited,now)).toEqual([original])
  const next=stageProducts([{...scheduled,publishAt:'2027-01-01T00:00:00Z'}],edited,now+3600001)
  expect(releasedProducts(next,now+3600001)).toEqual([{...scheduled,name:'Unreleased'}])
  expect(JSON.stringify(next[0].previousRelease)).not.toContain('previousRelease')
  expect(releasedProducts(stageProducts([{...scheduled,previousRelease:original}],[],now),now)).toEqual([])
})
test('product revisions ignore storage ids and internal snapshots but change with the page',()=>{
  const a=productFile(original)
  const b=productFile({...original,id:'other',previousRelease:scheduled,scenes:original.scenes?.map(x=>({...x,id:'changed'}))})
  expect(a).toEqual(b)
  expect(productFile(scheduled).revision).not.toEqual(a.revision)
  expect(JSON.stringify(a.product)).not.toContain('previousRelease')
})
