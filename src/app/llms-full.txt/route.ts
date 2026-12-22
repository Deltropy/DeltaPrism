import { loadLlmsData, renderLlmsFullTxt } from '@/lib/llms'

export const dynamic = 'force-dynamic'

export async function GET() {
  const data = await loadLlmsData(true)
  return new Response(renderLlmsFullTxt(data), {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=300',
    },
  })
}
