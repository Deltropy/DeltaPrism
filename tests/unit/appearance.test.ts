import { expect,test } from 'vitest'
import { appearance,appearanceSchema,homeOrder,sections } from '../../src/lib/appearance'
import { consoleHref } from '../../src/lib/admin-links'

test('existing sites retain their original section order and font',()=>{
  expect(homeOrder(null,'tiles')).toEqual(['products','brand','news','research','subscribe'])
  expect(homeOrder(undefined,'classic')).toEqual(sections)
  expect(appearance(null).font).toBe('brand')
})

test('the doorway stays first while the other sections follow the saved DOM order',()=>{
  const classic=['subscribe','brand','research','products','news']
  expect(homeOrder({classic},'classic',true)).toEqual(['brand','subscribe','research','products','news'])
  expect(homeOrder({classic},'classic')).toEqual(classic)
  expect(homeOrder({classic},'tiles')).toEqual(homeOrder(null,'tiles'))
})

test('malformed, incomplete or duplicate blocks cannot remove content',()=>{
  for(const entry of [{tiles:['news']},{classic:[...sections.slice(1),'products']},{header:'hidden'},{font:'url(x)'}]){
    expect(appearanceSchema.safeParse(entry).success).toBe(false)
    expect(appearance(entry)).toEqual(appearance(null))
  }
})

test('legacy login links preserve query and hash without changing API or external URLs',()=>{
  expect(consoleHref('/admin/login/?from=nav#signin')).toBe('/console/login?from=nav#signin')
  for(const href of ['/api/admin/export','/administrator','https://example.org/admin/login','/news?next=/admin']){
    expect(consoleHref(href)).toBe(href)
  }
})
