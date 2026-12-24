export interface PushPayload {
  event: 'post.published' | 'announcement.published'
  title: string
  summary: string
  url: string
  publishedAt: string
}

export interface WebhookTarget {
  channel: 'slack' | 'discord' | 'feishu' | 'telegram' | 'custom'
  url: string
}

export function formatWebhookBody(channel: WebhookTarget['channel'], payload: PushPayload) {
  switch (channel) {
    case 'slack':
      return { text: `*${payload.title}*\n${payload.summary}\n${payload.url}` }
    case 'discord':
      return { content: `**${payload.title}**\n${payload.summary}\n${payload.url}` }
    case 'feishu':
      return {
        msg_type: 'text',
        content: { text: `${payload.title}\n${payload.summary}\n${payload.url}` },
      }
    case 'telegram':
      return { text: `${payload.title}\n${payload.summary}\n${payload.url}` }
    default:
      return payload
  }
}

// Limit reads even when Content-Length is missing or the server streams forever.
async function excerpt(res: Response, endpoint: string) {
  const reader = res.body?.getReader()
  if (!reader) return ''
  const decoder = new TextDecoder()
  let text = ''
  let remaining = 8192
  try {
    while (remaining > 0) {
      const { done, value } = await reader.read()
      if (done) break
      text += decoder.decode(value.subarray(0, remaining), { stream: true })
      remaining -= value.length
    }
    text += decoder.decode()
  } catch {
    text += ' [incomplete]'
  } finally {
    void reader.cancel().catch(() => {})
  }
  const url = new URL(endpoint)
  for (const secret of [endpoint, ...url.searchParams.values(), ...url.pathname.split('/').filter(s=>s.length >= 8)]) {
    if (secret) text = text.replaceAll(secret, '[redacted]')
  }
  return text.replaceAll('\u0000','').replace(/("(?:token|secret|password|api_key|authorization)"\s*:\s*")[^"]*/gi,'$1[redacted]')
    .slice(0,8192) + (remaining <= 0 ? '…' : '')
}

export async function dispatchWebhook(target: WebhookTarget, payload: PushPayload) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 8000)
  try {
    const res = await fetch(target.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(formatWebhookBody(target.channel, payload)),
      signal: controller.signal,
      redirect: 'manual',
    })
    return { ok: res.ok, status: res.status, response: await excerpt(res, target.url), failure: res.ok ? null : 'http' }
  } catch {
    return { ok: false, status: 0, response: '', failure: controller.signal.aborted ? 'timeout' : 'network' }
  } finally {
    clearTimeout(timer)
  }
}
