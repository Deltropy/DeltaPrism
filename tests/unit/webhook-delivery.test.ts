import { afterEach, expect, test, vi } from 'vitest'
import type { Payload } from 'payload'
import { dispatchWebhook, type PushPayload } from '../../src/lib/push'
import { notifyWebhooks, replayWebhook } from '../../src/lib/webhooks'

const hook = {id: 42, name: 'Local', channel: 'custom' as const, active:true,
  url:'http://localhost:9001/secret-token?key=topsecret',events:['post.published']}
const event: PushPayload = {event:'post.published',title:'Launch',summary:'Test',
  url:'https://example.org/news/launch',publishedAt:'2026-12-24T00:00:00Z'}

afterEach(()=>vi.unstubAllGlobals())

test('limits the response, masks echoed secrets and never follows redirects',async()=>{
  const send=vi.fn().mockResolvedValue(new Response(
    hook.url+' {"token":"sensitive"}\u0000'+'x'.repeat(16000),{status:307},
  ))
  vi.stubGlobal('fetch',send)
  const result=await dispatchWebhook(hook,event)
  expect(result).toMatchObject({ok:false,status:307,failure:'http'})
  expect(result.response).not.toMatch(/secret|sensitive|\u0000/)
  expect(result.response.length).toBeLessThanOrEqual(8193)
  expect(result.response.endsWith('…')).toBe(true)
  expect(send).toHaveBeenCalledWith(hook.url,expect.objectContaining({redirect:'manual'}))
})

test('network errors do not store the thrown URL or invent an HTTP response',async()=>{
  vi.stubGlobal('fetch',vi.fn().mockRejectedValue(new Error(hook.url)))
  expect(await dispatchWebhook(hook,event)).toEqual({ok:false,status:0,response:'',failure:'network'})
})

test('records failures, checks the current channel and retries only the saved event',async()=>{
  const send=vi.fn().mockResolvedValueOnce(new Response('busy',{status:503}))
    .mockResolvedValueOnce(new Response('ok'))
  vi.stubGlobal('fetch',send)
  const create=vi.fn().mockResolvedValueOnce({id:1}).mockResolvedValueOnce({id:2})
  const update=vi.fn()
  const findByID=vi.fn()
  const payload={find:async()=>({docs:[hook]}),create,update,findByID,logger:{error:vi.fn()}} as unknown as Payload
  await notifyWebhooks(payload,event)
  const initial=create.mock.calls[0][0].data
  expect(JSON.stringify(initial)).not.toContain('topsecret')
  expect(update.mock.calls[0][0].data).toMatchObject({state:'failed',responseText:'busy',httpStatus:503})
  const log={...initial,id:1,state:'failed'}
  for(const changed of [null,{...hook,active:false},{...hook,events:[]},{...hook,url:'http://localhost/new'}]){
    findByID.mockResolvedValueOnce(log).mockResolvedValueOnce(changed)
    expect(await replayWebhook(payload,1)).toBe('changed')
  }
  findByID.mockResolvedValueOnce({...log,state:'success'})
  expect(await replayWebhook(payload,1)).toBe('unavailable')
  expect(send).toHaveBeenCalledTimes(1)
  findByID.mockResolvedValueOnce(log).mockResolvedValueOnce(hook)
  expect(await replayWebhook(payload,1)).toBe('success')
  expect(create.mock.calls[1][0].data.retryOf).toBe(1)
  expect(send.mock.calls[1][1].body).toEqual(send.mock.calls[0][1].body)
  expect(update.mock.calls[1][0].data).toMatchObject({state:'success',httpStatus:200})
})

test('a concurrent replay losing the database claim never sends a second request',async()=>{
  const send=vi.fn()
  vi.stubGlobal('fetch',send)
  const create=vi.fn().mockResolvedValueOnce({id:1}).mockRejectedValueOnce(new Error('duplicate'))
  const findByID=vi.fn()
  const payload={find:async()=>({docs:[hook]}),create,update:vi.fn(),findByID,
    count:async()=>({totalDocs:1}),logger:{error:vi.fn()}} as unknown as Payload
  send.mockRejectedValueOnce(new Error('offline'))
  await notifyWebhooks(payload,event)
  findByID.mockResolvedValueOnce({...create.mock.calls[0][0].data,state:'failed'}).mockResolvedValueOnce(hook)
  expect(await replayWebhook(payload,1)).toBe('duplicate')
  expect(send).toHaveBeenCalledTimes(1)
})
