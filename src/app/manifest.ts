import type { MetadataRoute } from 'next'
import { demo } from '@/lib/preset'
import { settings } from '@/lib/public-content'
import { searchDescription, siteTitle } from '@/lib/site-metadata'

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  const s = await settings()
  const name = siteTitle(s, 'en', demo)
  const shortName = s.organization || (demo ? 'Deltropy' : 'DeltaPrism')
  const description = searchDescription(s, demo)

  return {
    name,
    short_name: shortName,
    description,
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#f8fafc',
    theme_color: s.darkAccent || '#0f172a',
    icons: [
      {
        src: '/apple-touch-icon.png',
        sizes: '180x180',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/favicon-32.png',
        sizes: '32x32',
        type: 'image/png',
      },
      {
        src: '/favicon.svg',
        sizes: 'any',
        type: 'image/svg+xml',
        purpose: 'any',
      },
    ],
    shortcuts: [
      {
        name: 'News',
        short_name: 'News',
        url: '/news',
      },
      {
        name: 'Console',
        short_name: 'Console',
        url: '/console',
      },
    ],
  }
}
