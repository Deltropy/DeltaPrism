import { getPayload } from 'payload'
import config from '@/payload.config'
import { authenticateMcp, authErrorResponse } from '@/lib/mcp/auth'
import { createMcpServer } from '@/lib/mcp/tools'
import { SseTransport, registerSseSession, sseSessions } from '@/lib/mcp/sse'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const payload = await getPayload({ config })
  const auth = await authenticateMcp(request, payload)
  if (!auth.ok) return authErrorResponse(auth)

  const transport = new SseTransport('/api/mcp/messages')
  const server = createMcpServer(payload,auth)
  let cleanup = () => {}

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      transport.attach(controller)
      const timer = setInterval(() => {
        const session = sseSessions().get(transport.sessionId)
        if (!session) return
        session.lastSeen = Date.now()
        transport.ping()
      }, 25000)
      timer.unref?.()
      cleanup = () => {
        clearInterval(timer)
        sseSessions().delete(transport.sessionId)
      }
      registerSseSession({ identity:auth.identity, transport, server, timer, lastSeen: Date.now() })
    },
    cancel() {
      cleanup()
      void server.close().catch(() => {})
    },
  })

  transport.onclose = () => cleanup()
  await server.connect(transport)

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    },
  })
}
