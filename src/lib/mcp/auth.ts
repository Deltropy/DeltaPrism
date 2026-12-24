import { resolveToken,tokenPrefix,type Scope } from '../security/tokens'
import { digest } from '../security/factors'
import type { Payload } from 'payload'
import type { User } from '@/payload-types'
import { isAdminUser } from '@/lib/access'

export type McpAdmin = User & { collection: 'users' }

export type McpAuthResult =
  | { ok: true; payload: Payload; user: McpAdmin; scope:Scope; identity:string; tokenId?:number }
  | { ok: false; status: 401 | 403; error: string; message: string }

/** Read an API key from Bearer, X-API-Key or Payload's native API-Key header. */
export function extractApiKey(request: Request) {
  const authorization = request.headers.get('authorization') || ''
  const bearer = authorization.match(/^Bearer\s+(.+)$/i)
  if (bearer) return bearer[1].trim()
  const payloadKey = authorization.match(/^users\s+API-Key\s+(.+)$/i)
  if (payloadKey) return payloadKey[1].trim()
  return (request.headers.get('x-api-key') || '').trim()
}

export async function authenticateMcp(request: Request, payload: Payload): Promise<McpAuthResult> {
  const key = extractApiKey(request)
  if (!key) {
    return {
      ok: false, status: 401, error: 'unauthorized',
      message: '需要管理员 API Key。请在请求头中发送 Authorization: Bearer <API Key> 或 X-API-Key: <API Key>。',
    }
  }
  try {
    const identity=digest(key)
    if(key.startsWith(tokenPrefix)){
      const session=await resolveToken(payload,key)
      if(!session)return {ok:false,status:401,error:'invalid_pat',message:'PAT 无效、已过期或已撤销。'}
      return {ok:true,payload,identity,...session}
    }
    const headers = new Headers()
    // Reuse Payload's own API key strategy so encrypted keys and their HMAC index stay in one place.
    headers.set('authorization', `users API-Key ${key}`)
    const { user } = await payload.auth({ headers })
    if (!user || user.collection !== 'users') {
      return { ok: false, status: 401, error: 'invalid_api_key', message: 'API Key 无效或已失效，请重新生成。' }
    }
    if (!isAdminUser(user) || (user.approvalStatus && user.approvalStatus!=='approved')) {
      return { ok: false, status: 403, error: 'forbidden', message: 'MCP 服务仅允许管理员角色的 API Key。' }
    }
    return { ok: true, payload, user: user as McpAdmin,scope:'write',identity }
  } catch {
    return { ok: false, status: 401, error: 'invalid_api_key', message: 'API Key 无效或已失效，请重新生成。' }
  }
}

export function authErrorResponse(result: Extract<McpAuthResult, { ok: false }>) {
  return Response.json(
    { error: result.error, message: result.message },
    {
      status: result.status,
      headers: {
        'Cache-Control': 'no-store',
        'WWW-Authenticate': 'Bearer realm="DeltaPrism MCP"',
      },
    },
  )
}
