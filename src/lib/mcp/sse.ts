import { JSONRPCMessageSchema, type JSONRPCMessage, type MessageExtraInfo } from '@modelcontextprotocol/sdk/types.js'
import type { Transport } from '@modelcontextprotocol/sdk/shared/transport.js'
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'

/** SSE transport over Web Streams so it can run inside Next.js route handlers. */
export class SseTransport implements Transport {
  onclose?: () => void
  onerror?: (error: Error) => void
  onmessage?: (message: JSONRPCMessage, extra?: MessageExtraInfo) => void
  readonly sessionId: string
  private controller: ReadableStreamDefaultController<Uint8Array> | null = null
  private encoder = new TextEncoder()
  private closed = false

  constructor(private endpoint: string) {
    this.sessionId = crypto.randomUUID()
  }

  async start() {}

  attach(controller: ReadableStreamDefaultController<Uint8Array>) {
    this.controller = controller
    this.write(`event: endpoint\ndata: ${this.endpoint}?sessionId=${encodeURIComponent(this.sessionId)}\n\n`)
  }

  ping() {
    this.write(': ping\n\n')
  }

  private write(chunk: string) {
    if (this.closed || !this.controller) return
    try {
      this.controller.enqueue(this.encoder.encode(chunk))
    } catch {
      this.closed = true
    }
  }

  async send(message: JSONRPCMessage) {
    this.write(`event: message\ndata: ${JSON.stringify(message)}\n\n`)
  }

  async handleMessage(message: unknown, extra?: MessageExtraInfo) {
    let parsed: JSONRPCMessage
    try {
      parsed = JSONRPCMessageSchema.parse(message)
    } catch (error) {
      this.onerror?.(error instanceof Error ? error : new Error('Invalid JSON-RPC message'))
      throw error
    }
    this.onmessage?.(parsed, extra)
  }

  async close() {
    if (this.closed) return
    this.closed = true
    try {
      this.controller?.close()
    } catch {}
    this.onclose?.()
  }
}

export type SseSession = {
  identity:string
  transport: SseTransport
  server: McpServer
  timer: ReturnType<typeof setInterval>
  lastSeen: number
}

const store = globalThis as typeof globalThis & { __deltaprismMcpSessions?: Map<string, SseSession> }
const MAX_SESSIONS = 64
const IDLE_MS = 30 * 60 * 1000

export function sseSessions() {
  if (!store.__deltaprismMcpSessions) store.__deltaprismMcpSessions = new Map()
  return store.__deltaprismMcpSessions
}

export function pruneSseSessions() {
  const now = Date.now()
  const sessions = sseSessions()
  for (const [id, session] of sessions) {
    if (now - session.lastSeen > IDLE_MS) void dropSseSession(id)
  }
}

export function registerSseSession(session: SseSession) {
  pruneSseSessions()
  const sessions = sseSessions()
  while (sessions.size >= MAX_SESSIONS) {
    const oldest = sessions.keys().next().value
    if (oldest === undefined) break
    void dropSseSession(oldest)
  }
  sessions.set(session.transport.sessionId, session)
}

export async function dropSseSession(sessionId: string) {
  const sessions = sseSessions()
  const session = sessions.get(sessionId)
  if (!session) return
  sessions.delete(sessionId)
  clearInterval(session.timer)
  await session.server.close().catch(() => {})
}

export async function closeAllSseSessions() {
  for (const id of [...sseSessions().keys()]) await dropSseSession(id)
}
