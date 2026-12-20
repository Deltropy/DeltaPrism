import { notFound, permanentRedirect, redirect } from 'next/navigation'
import { cms } from '@/lib/public-content'
import { normalizeRedirectFrom } from '@/collections/Redirects'

export default async function NotFoundCatchAll({
  params,
}: {
  params: Promise<{ notFound?: string[] }>
}) {
  const { notFound: segments } = await params
  if (segments?.length) {
    const path = normalizeRedirectFrom('/' + segments.join('/'))
    try {
      const client = await cms()
      if (client) {
        const res = await client.find({
          collection: 'redirects',
          where: { and: [{ from: { equals: path } }, { active: { equals: true } }] },
          limit: 1,
          depth: 0,
          overrideAccess: true,
        })
        const rule = res.docs[0]
        if (rule?.to) {
          if (rule.code === '302' || rule.code === '307') redirect(rule.to)
          permanentRedirect(rule.to)
        }
      }
    } catch (err) {
      // Re-throw Next.js redirect signals; ignore DB errors when table isn't initialized yet.
      if (err && typeof err === 'object' && 'digest' in err && String((err as { digest?: unknown }).digest).startsWith('NEXT_REDIRECT')) {
        throw err
      }
    }
  }
  notFound()
}
