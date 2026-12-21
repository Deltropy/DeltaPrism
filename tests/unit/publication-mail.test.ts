import { afterEach, expect, test, vi } from 'vitest'
import { announce } from '../../src/lib/mailer'

const sendMail = vi.hoisted(() => vi.fn())
vi.mock('nodemailer', () => ({ createTransport: () => ({ sendMail }) }))
afterEach(() => {
  vi.unstubAllEnvs()
  sendMail.mockReset()
})

function fixture(notify = true) {
  vi.stubEnv('PAYLOAD_SECRET', 'local-test-secret')
  const payload = {
    logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
    findGlobal: vi.fn(async ({ slug }) => slug === 'mail-settings'
      ? { enabled: true, notify, host: 'smtp.example.org', port: 587, sender: 'news@example.org' }
      : { publicUrl: 'https://example.org' }),
    findByID: vi.fn(async () => ({
      slug: 'research', title: { en: 'Research', 'zh-CN': '调研' }, excerpt: { 'zh-CN': '摘要' },
    })),
    find: vi.fn(async () => ({ docs: [
      { id: 1, email: 'a@example.org', locale: 'zh-TW' },
      { id: 2, email: 'b@example.org', locale: 'en' },
    ] })),
  }
  const req = { payload }
  const publish = (overrides = {}) => announce({
    doc: { id: 9, _status: 'published', title: null },
    previousDoc: { _status: 'draft' }, req, context: { sendNewsletter: true }, ...overrides,
  } as never)
  return { payload, req, publish }
}

test('published projections use saved translations in the same transaction', async () => {
  const { payload, publish, req } = fixture()
  await publish()
  expect(payload.findByID).toHaveBeenCalledWith(expect.objectContaining({ id: 9, req, locale: 'all', draft: false }))
  expect(payload.find).toHaveBeenCalledWith(expect.objectContaining({ where: { active: { equals: true } } }))
  expect(sendMail).toHaveBeenCalledTimes(2)
  expect(sendMail.mock.calls[0][0]).toMatchObject({ subject: '调研', text: expect.stringContaining('摘要') })
  expect(sendMail.mock.calls[1][0]).toMatchObject({ subject: 'Research', html: expect.stringContaining('https://example.org/news/research') })
})

test('one SMTP rejection does not block other readers or expose addresses', async () => {
  const { payload, publish } = fixture()
  sendMail.mockRejectedValueOnce(Object.assign(Error('a@example.org'), { responseCode: 550 }))
  await publish()
  expect(sendMail).toHaveBeenCalledTimes(2)
  expect(payload.logger.error).toHaveBeenCalledWith(expect.objectContaining({ subscriberId: 1, responseCode: 550 }), expect.any(String))
  expect(JSON.stringify(payload.logger.error.mock.calls)).not.toContain('@')
  expect(payload.logger.info).toHaveBeenCalledWith({ active: 2, matched: 2, accepted: 1, postId: 9 }, expect.any(String))
})

test('drafts, seeds, edits and disabled notifications do not deliver', async () => {
  const { payload, publish } = fixture(false)
  await publish({ doc: { _status: 'draft' } })
  await publish({ context: { seed: true, sendNewsletter: true } })
  await publish({ previousDoc: { _status: 'published' } })
  expect(payload.findGlobal).not.toHaveBeenCalled()
  await publish()
  expect(payload.logger.warn).toHaveBeenCalledWith(expect.stringContaining('notifications disabled'))
  expect(sendMail).not.toHaveBeenCalled()
})

test('silent publication and future-dated posts skip email even with SMTP enabled', async () => {
  const { payload, publish } = fixture()
  await publish({ context: {} })
  await publish({ doc: { _status: 'published', publishedAt: '2099-01-01' } })
  expect(payload.findGlobal).not.toHaveBeenCalled()
  expect(sendMail).not.toHaveBeenCalled()
})
