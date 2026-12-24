import { expect,test,vi } from 'vitest'
import type { Payload } from 'payload'
import { mediaFolder } from '@/lib/media/folder'
import { referenceIndex,scanMedia } from '@/lib/media/references'
import { storageConfig } from '@/lib/media/storage'
import { executeBulkOperation } from '@/lib/bulk'

const assets=[
  {id:1,filename:'封 面.png',sizes:{webp:{filename:'small.webp'},avif:{filename:'compact.avif'}}},
  {id:2,filename:'guide.pdf',vaultPath:'Assets/guide.pdf'},
  {id:3,filename:'unused.png'},
]

test('logical paths support nested groups, reject ambiguous segments and never become file paths',async()=>{
  for(const name of ['','产品/说明','Release 2/Photos'])expect(mediaFolder.parse(name)).toBe(name)
  for(const name of ['..','/root','a/../b','a//b','a/ ','a\\b','*','x/'.repeat(8)+'y'])
    expect(mediaFolder.safeParse(name).success).toBe(false)
  const update=vi.fn()
  await executeBulkOperation({update} as unknown as Payload,{role:'editor'},
    {collection:'media',action:'update',ids:[1,1],data:{directory:'New/Folder'}})
  expect(update).toHaveBeenCalledExactlyOnceWith({collection:'media',id:1,data:{directory:'New/Folder'}})
})

test('localized Markdown, derived URLs, uploads, relations and Vault paths protect originals',()=>{
  const {inspect,refs}=referenceIndex(assets)
  inspect({'zh-CN':'![](/api/media/file/'+encodeURIComponent('封 面.png')+'?v=1)'},'article')
  inspect({html:'<img src="/api/media/file/small.webp#full">'},'page')
  inspect({media:[1,{id:1}]},'moment')
  inspect({body:{type:'upload',relationTo:'media',value:1}},'lexical')
  inspect('https://example.com/api/media/file/compact.avif','logo')
  expect([...refs.get(1)!]).toEqual(['article','page','moment','lexical','logo'])
  expect([...refs.get(2)!]).toEqual(['Vault'])
  expect(refs.get(3)?.size).toBe(0)
})

test('a later page of old revisions still blocks removal and a failed scan propagates',async()=>{
  const client={findGlobal:vi.fn(),find:vi.fn().mockResolvedValue({docs:[]}),
    findVersions:vi.fn().mockResolvedValueOnce({docs:[],hasNextPage:true})
      .mockResolvedValueOnce({docs:[{id:7,version:{cover:1}}]}).mockResolvedValue({docs:[]})}
  expect((await scanMedia(client as unknown as Payload,assets)).get(1)?.has('posts · revision #7')).toBe(true)
  client.find.mockRejectedValueOnce(Error('offline'))
  await expect(scanMedia(client as unknown as Payload,assets)).rejects.toThrow('offline')
})

test('storage stays local by default, separates presets and validates remote configuration',()=>{
  const env={NODE_ENV:'test'} as const
  expect(storageConfig(env,true).enabled).toBe(false)
  const r2={...env,MEDIA_STORAGE:'r2',S3_BUCKET:'site',S3_ENDPOINT:'https://example.com'}
  expect(storageConfig(r2,false).config.region).toBe('auto')
  expect(storageConfig(r2,true).prefix).not.toBe(storageConfig(r2,false).prefix)
  expect(()=>storageConfig({...r2,S3_ENDPOINT:''},true)).toThrow()
  expect(()=>storageConfig({...r2,S3_ENDPOINT:'http://example.com'},true)).toThrow()
  expect(()=>storageConfig({...r2,S3_ACCESS_KEY_ID:'missing-pair'},true)).toThrow()
})
