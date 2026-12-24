import { audited,identify } from '@/lib/security/request'
import { getPayload } from 'payload'
import config from '@/payload.config'
import { mailer } from '@/lib/mailer'
import { siteUrl } from '@/lib/preset'
import { emailBrand, smtpTestEmail } from '@/lib/email-template'

export const runtime = 'nodejs'

async function handlePOST(request: Request) {
  const error = (message: string, status = 400) => Response.json({ error: message }, { status })
  if (request.headers.get('x-mail-test') !== '1' || request.headers.get('sec-fetch-site') === 'cross-site')
    return error('请从站内后台访问', 403)
  const client = await getPayload({ config })
  const { user } = await client.auth({ headers: request.headers })
    if(user)identify(request,client,Number(user.id))
  if (!user || user.collection !== 'users' || (user.role !== 'admin' && user.id !== 1)) return error('请先以管理员登录后台', 401)
  const body = await request.json().catch(() => null)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (email.length > 254 || !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email)) return error('请输入有效邮箱')
  try {
    const send = await mailer(client, false, false)
    if (!send) return error('请先保存 SMTP 主机、端口和发件地址', 503)
    const settings = await client.findGlobal({ slug: 'site-settings', depth: 0 })
    await send(email, smtpTestEmail(emailBrand(settings, siteUrl(settings))))
    return Response.json({ ok: true })
  } catch {
    return error('测试邮件发送失败，请检查 SMTP 配置', 502)
  }
}

export const POST=audited('mail-test',handlePOST)
