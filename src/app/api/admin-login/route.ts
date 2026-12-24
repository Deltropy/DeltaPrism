import { audit } from '@/lib/security/audit'
import { createHmac } from 'node:crypto'
import { getPayload } from 'payload'
import { generateCookie, generatePayloadCookie } from 'payload/shared'
import config from '@/payload.config'

export const runtime = 'nodejs'

const REMEMBER_SECONDS = 30 * 24 * 60 * 60

async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  const type = request.headers.get('content-type') || ''
  if (type.includes('application/json')) {
    const body = await request.json().catch(() => null)
    return body && typeof body === 'object' ? body as Record<string, unknown> : null
  }
  const form = await request.formData().catch(() => null)
  if (!form) return null
  const raw = form.get('_payload')
  if (typeof raw === 'string') {
    try {
      const parsed: unknown = JSON.parse(raw)
      return parsed && typeof parsed === 'object' ? parsed as Record<string, unknown> : null
    } catch {
      return null
    }
  }
  return {
    email: form.get('email'),
    password: form.get('password'),
    remember: form.get('remember'),
  }
}

function truthy(value: unknown) {
  return value === true || value === 'true' || value === 'on' || value === 1 || value === '1'
}

function signJwt(claims: Record<string, unknown>, secret: string) {
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const header = encode({ alg: 'HS256', authVersion: 1, typ: 'JWT' })
  const body = encode(claims)
  const signature = createHmac('sha256', secret).update(`${header}.${body}`).digest('base64url')
  return `${header}.${body}.${signature}`
}

export async function POST(request: Request) {
  if (request.headers.get('sec-fetch-site') === 'cross-site') {
    return Response.json({ message: '请求来源无效 / Invalid request origin' }, { status: 403 })
  }
  const body = await readBody(request)
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  if (!email || !password) {
    return Response.json({ message: '请输入邮箱和密码 / Enter your email and password.' }, { status: 400 })
  }
  const remember = truthy(body?.remember)
  const payload = await getPayload({ config })
  try {
    const result = await payload.login({ collection: 'users', data: { email, password }, context:{factorCode:typeof body?.code==='string'?body.code.slice(0,40):''} })
    if (!result.user || !result.token) {
      return Response.json({ message: '邮箱或密码错误，请重试。 / Incorrect email or password.' }, { status: 401 })
    }
    const authConfig = payload.collections.users.config.auth
    let token = result.token
    let exp = result.exp
    let cookie: string
    if (remember) {
      const parts = token.split('.')
      let claims: Record<string, unknown> | null = null
      if (parts.length === 3) {
        try {
          claims = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as Record<string, unknown>
        } catch {
          claims = null
        }
      }
      const sid = typeof claims?.sid === 'string' ? claims.sid : ''
      let remembered = false
      if (claims && sid) {
        const issuedAt = Math.floor(Date.now() / 1000)
        const longExp = issuedAt + REMEMBER_SECONDS
        const longToken = signJwt({ ...claims, iat: issuedAt, exp: longExp }, payload.secret)
        try {
          const userDoc = await payload.findByID({
            collection: 'users',
            id: result.user.id,
            depth: 0,
            overrideAccess: true,
            showHiddenFields: true,
          })
          const sessions = Array.isArray(userDoc.sessions)
            ? userDoc.sessions.map(session => session.id === sid
              ? { ...session, expiresAt: new Date(longExp * 1000).toISOString() }
              : session)
            : []
          if (sessions.some(session => session.id === sid)) {
            await payload.update({
              collection: 'users',
              id: result.user.id,
              data: { sessions },
              depth: 0,
              overrideAccess: true,
            })
            token = longToken
            exp = longExp
            remembered = true
          }
        } catch (error) {
          payload.logger.error('Could not extend session for remember-me login: ' + (error instanceof Error ? error.message : 'unknown'))
        }
      }
      if (remembered) {
        const sameSite = typeof authConfig.cookies.sameSite === 'string'
          ? authConfig.cookies.sameSite
          : authConfig.cookies.sameSite ? 'Strict' : undefined
        cookie = generateCookie<false>({
          name: `${payload.config.cookiePrefix}-token`,
          value: token,
          expires: new Date(exp! * 1000),
          httpOnly: true,
          path: '/',
          returnCookieAsObject: false,
          sameSite,
          secure: authConfig.cookies.secure,
        })
      } else {
        cookie = generatePayloadCookie({
          collectionAuthConfig: authConfig,
          cookiePrefix: payload.config.cookiePrefix,
          token,
        })
      }
    } else {
      cookie = generatePayloadCookie({
        collectionAuthConfig: authConfig,
        cookiePrefix: payload.config.cookiePrefix,
        token,
      })
    }
    return Response.json(
      { message: '登录成功', exp, token, user: result.user },
      { headers: { 'Set-Cookie': cookie, 'Cache-Control': 'no-store' } },
    )
  } catch (error) {
    if(error instanceof Error && ['factor_required','factor_invalid','factor_limited'].includes(error.message)){
      return Response.json({factor:true,message:error.message},{status:error.message==='factor_limited'?429:401,headers:{'Cache-Control':'no-store'}})
    }
    await audit(payload,null,'login','denied')
    const status = typeof (error as { status?: unknown } | null)?.status === 'number'
      ? (error as { status: number }).status
      : 401
    const message = status === 403 && typeof (error as { message?: unknown } | null)?.message === 'string'
      ? (error as { message: string }).message
      : '邮箱或密码错误，请重试。 / Incorrect email or password.'
    return Response.json({ message }, { status: status === 403 ? 403 : 401 })
  }
}
