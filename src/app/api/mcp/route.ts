import { getPayload } from 'payload'
import config from '@/payload.config'
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import { authenticateMcp, authErrorResponse } from '@/lib/mcp/auth'
import { createMcpServer } from '@/lib/mcp/tools'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

async function handle(request: Request) {
  const payload = await getPayload({ config })
  const auth = await authenticateMcp(request, payload)
  if (!auth.ok) return authErrorResponse(auth)
  if (request.method !== 'POST') {
    return Response.json(
      {
        error: 'method_not_allowed',
        message: 'Use POST /api/mcp for Streamable HTTP, or GET /api/mcp/sse for the legacy SSE transport.',
      },
      { status: 405, headers: { Allow: 'POST', 'Cache-Control': 'no-store' } },
    )
  }
  // Stateless Streamable HTTP: one transport and server per request, JSON responses.
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  })
  const server = createMcpServer(payload,auth)
  await server.connect(transport)
  try {
    return await transport.handleRequest(request)
  } finally {
    await server.close().catch(() => {})
  }
}

export async function POST(request: Request) {
  return handle(request)
}

export async function GET(request: Request) {
  return handle(request)
}

export async function DELETE(request: Request) {
  return handle(request)
}
