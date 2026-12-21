import { afterEach, expect, test, vi } from 'vitest'
import type { Payload } from 'payload'
import { deliverManual, validSelection } from '../../src/lib/manual-mail'

const sendMail=vi.hoisted(()=>vi.fn())
vi.mock('nodemailer',()=>({createTransport:()=>({sendMail})}))
afterEach(()=>{vi.unstubAllEnvs();sendMail.mockReset()})

const rows=[{id:1,email:'one@example.invalid'},{id:2,email:'two@example.invalid'}]
function fixture() {
  vi.stubEnv('PAYLOAD_SECRET','manual-test')
  return {
    logger:{error:vi.fn()},
    findGlobal:vi.fn(async ({slug})=>slug==='mail-settings'
      ? {enabled:true,notify:false,host:'localhost',sender:'sender@example.invalid',port:465}
      : {publicUrl:'https://example.invalid'}),
    find:vi.fn(async()=>({docs:rows})),
  }
}

test('manual send rechecks active subscribers and uses independent messages with opt-out links',async()=>{
  const api=fixture()
  const targets=[...rows,{id:3,email:'unsubscribed@example.invalid'}]
  sendMail.mockRejectedValueOnce(Error('failed'))
  const status=await deliverManual(api as unknown as Payload,'subscribers',targets,'Subject','<b>Text</b>\nNext line')
  expect(api.find).toHaveBeenCalledWith(expect.objectContaining({where:{active:{equals:true},id:{in:[1,2,3]}}}))
  expect(status).toEqual({accepted:1,skipped:1,failed:[rows[0].email]})
  expect(sendMail).toHaveBeenCalledTimes(2)
  const second=sendMail.mock.calls[1][0]
  expect(second.to).toBe(rows[1].email)
  expect(second.html).toContain('&lt;b&gt;Text&lt;/b&gt;')
  expect(second.text).toContain('/api/subscribe?id=2&remove=')
  expect(second.text).toContain('/subscription#2.')
  expect(second.text).not.toContain(rows[0].email)
})

test('account sends only target approved accounts with unchanged addresses',async()=>{
  const api=fixture()
  const status=await deliverManual(api as unknown as Payload,'users',[rows[0],{id:2,email:'old@example.invalid'}],'Subject','Body')
  expect(api.find).toHaveBeenCalledWith(expect.objectContaining({where:{approvalStatus:{equals:'approved'},id:{in:[1,2]}}}))
  expect(status).toEqual({accepted:1,skipped:1,failed:[]})
  expect(sendMail.mock.calls[0][0].text).not.toContain('/api/subscribe')
  for(const invalid of [[],[0],[1,'2'],null]) expect(validSelection(invalid)).toBe(false)
})
