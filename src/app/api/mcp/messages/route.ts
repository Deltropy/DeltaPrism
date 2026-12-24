import { getPayload } from 'payload'
import config from '@/payload.config'
import { authenticateMcp, authErrorResponse } from '@/lib/mcp/auth'
import { sseSessions } from '@/lib/mcp/sse'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const MAX_MESSAGE_BYTES = 1024 * 1024

export async function POST(request: Request) {
  const payload = await getPayload({ config })
  const auth = await authenticateMcp(request, payload)
  if (!auth.ok) return authErrorResponse(auth)

  const sessionId = new URL(request.url).searchParams.get('sessionId') || ''
  const session = sseSessions().get(sessionId)
  if (!session || session.identity!==auth.identity) {
    return Response.json(
      { error: 'session_not_found', message: 'SSE 会话不存在或已断开，请重新连接 /api/mcp/sse。' },
      { status: 404, headers: { 'Cache-Control': 'no-store' } },
    )
  }
  session.lastSeen = Date.now()

  const text = await request.text()
  if (Buffer.byteLength(text) > MAX_MESSAGE_BYTES) {
    return Response.json({ error: 'payload_too_large' }, { status: 413, headers: { 'Cache-Control': 'no-store' } })
  }
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    return Response.json({ error: 'invalid_json', message: '请求体必须是 JSON-RPC 消息。' }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
  }
  const headers: Record<string, string> = {}
  request.headers.forEach((value, key) => { headers[key] = value })
  try {
    await session.transport.handleMessage(body, { requestInfo: { headers, url: new URL(request.url) } })
  } catch {
    return Response.json({ error: 'invalid_request', message: '无效的 JSON-RPC 消息。' }, { status: 400, headers: { 'Cache-Control': 'no-store' } })
  }
  return new Response('Accepted', { status: 202, headers: { 'Cache-Control': 'no-store' } })
}
