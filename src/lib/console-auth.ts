import { identify } from './security/request'
import { resolveToken,tokenPrefix } from './security/tokens'
import { audit } from './security/audit'
import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { getPayload, type Payload } from 'payload'
import config from '@payload-config'
import { isAdminUser, isStaffUser } from './access'

export type ConsoleUser = {
  id: number
  email: string
  name?: string | null
  role?: 'admin' | 'editor' | 'member' | null
  approvalStatus?: string | null
  photo?: string | null
}

export async function getConsoleSession(): Promise<{ payload: Payload; user: ConsoleUser } | null> {
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('build:build@')) return null
  try {
    const payload = await getPayload({ config })
    const reqHeaders = await headers()
    const { user } = await payload.auth({ headers: reqHeaders })
    if (!user || user.collection !== 'users' || !isStaffUser(user)) return null
    let photo: string | null = null
    try {
      const { docs } = await payload.find({
        collection: 'members',
        where: { account: { equals: user.id } },
        depth: 1,
        limit: 1,
        overrideAccess: true,
      })
      const avatar = docs[0]?.avatar
      photo = avatar && typeof avatar === 'object' ? avatar.url || null : null
    } catch {}
    return {
      payload,
      user: {
        id: Number(user.id),
        email: String(user.email || ''),
        name: typeof user.name === 'string' ? user.name : null,
        role: user.role ?? null,
        approvalStatus: user.approvalStatus ?? null,
        photo,
      },
    }
  } catch {
    return null
  }
}

export async function requireConsoleApi(
  request: Request,
  options: { adminOnly?: boolean } = {},
): Promise<
  | { ok: true; payload: Payload; user: ConsoleUser; isAdmin: boolean; sid?:string }
  | { ok: false; response: NextResponse }
> {
  if (request.method !== 'GET' && request.headers.get('sec-fetch-site') === 'cross-site') {
    return { ok: false, response: NextResponse.json({ error: 'Cross-site request blocked' }, { status: 403 }) }
  }
  if (!process.env.DATABASE_URL || process.env.DATABASE_URL.includes('build:build@')) {
    return { ok: false, response: NextResponse.json({ error: 'Database unavailable' }, { status: 503 }) }
  }
  const payload = await getPayload({ config })
  const bearer=request.headers.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim()
  const key=bearer || request.headers.get('x-api-key')?.trim()
  const personal=key?.startsWith(tokenPrefix)
  const pat=personal && key?await resolveToken(payload,key):null
  if(personal && !pat)return {ok:false,response:noStoreJson({error:'Invalid token'},401)}
  if(pat){
    const path=new URL(request.url).pathname
    const content=/^\/api\/console\/(posts|moments|media)(\/\d+)?$/.test(path)
    if(!content || (request.method!=='GET' && pat.scope==='read')){
      await audit(payload,pat.user.id,'pat.access','denied',request.method,pat.tokenId)
      return {ok:false,response:noStoreJson({error:'Insufficient scope'},403)}
    }
  }
  const user=pat?.user || (await payload.auth({headers:request.headers})).user
  if (!user || user.collection !== 'users' || !isStaffUser(user)) {
    return { ok: false, response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }
  identify(request,payload,Number(user.id),pat?.tokenId)
  const admin = isAdminUser(user)
  if (options.adminOnly && !admin) {
    return { ok: false, response: NextResponse.json({ error: 'Admin only' }, { status: 403 }) }
  }
  return {
    ok: true,
    payload,
    isAdmin: admin,
    sid: '_sid' in user && typeof user._sid==='string'?user._sid:undefined,
    user: {
      id: Number(user.id),
      email: String(user.email || ''),
      name: typeof user.name === 'string' ? user.name : null,
      role: user.role ?? null,
      approvalStatus: user.approvalStatus ?? null,
    },
  }
}

export function noStoreJson(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { 'cache-control': 'no-store' } })
}
