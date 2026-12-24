import { expect,test,vi } from 'vitest'
import type { Subscriber } from '@/payload-types'
import { eligible,operation } from '@/lib/newsletter/catalog'
import { digestMessage,failureInfo } from '@/lib/newsletter/delivery'
import { emailBrand } from '@/lib/email-template'

const sub={id:1,email:'qa@example.com',locale:'en',active:true,featuredOnly:true,receive_product:false} as Subscriber
const posts=[
  {id:2,category:'product',featured:true},
  {id:3,category:'research',featured:false},
  {id:4,category:'research',featured:true},
] as const

test('group, active status, topic and featured preference must all match',()=>{
  expect(eligible(sub,[...posts],new Set([1]))).toEqual([4])
  expect(eligible(sub,[...posts],new Set([2]))).toEqual([])
  expect(eligible({...sub,active:false},[...posts])).toEqual([])
})
test('retry only accepts bounded batches and subjects cannot inject headers',()=>{
  expect(operation.safeParse({action:'retry',id:1,attempts:[1,2,3,4,5,6]}).success).toBe(false)
  const issue={action:'prepare',key:crypto.randomUUID(),subject:'News',posts:[4,3],group:null,intro:''}
  expect(operation.safeParse(issue).success).toBe(true)
  expect(operation.safeParse({...issue,subject:'News\r\nBcc: extra@example.com'}).success).toBe(false)
})
test('only permanent recipient rejection is a bounce, server details stay private',()=>{
  expect(failureInfo({command:'RCPT TO',responseCode:550,response:'private'})).toEqual({state:'bounced',detail:'SMTP 550'})
  expect(failureInfo({command:'RCPT TO',responseCode:451}).state).toBe('failed')
  expect(failureInfo({command:'AUTH',responseCode:535}).state).toBe('failed')
})
test('ordered digest escapes text and includes signed subscriber controls',()=>{
  vi.stubEnv('PAYLOAD_SECRET','newsletter-test')
  try{
    const brand=emailBrand({organization:'QA'},'https://example.com')
    const items=posts.map(p=>({...p,slug:'story-'+p.id,title:{en:'<Story '+p.id+'>',zh:'标题'},excerpt:{en:'',zh:''}}))
    const result=digestMessage(brand,'Weekly','<script>test</script>',items,sub)
    expect(result.html).not.toContain('<script>')
    expect(result.html).toContain('&lt;Story 2&gt;')
    expect(result.text.indexOf('/news/story-2')).toBeLessThan(result.text.indexOf('/news/story-3'))
    expect(result.text).toContain('/subscription#1.')
    expect(result.text).toContain('/api/subscribe?id=1&remove=')
  }finally{vi.unstubAllEnvs()}
})
