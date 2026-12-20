import { SiteHead } from '@/components/site-head'
import { homeTitle, searchDescription, siteTitle } from '@/lib/site-metadata'
import { PlainHeader } from '@/components/plain-site'
import { settings } from '@/lib/public-content'
import { PublicOptions } from '@/components/site-options'
import type { Metadata, Viewport } from 'next'
import { brand } from '@/config/brand'
import { demo, siteUrl } from '@/lib/preset'
import React, { Suspense } from 'react'
import { SiteProvider } from '@/components/theme-provider'
import { SiteHeader } from '@/components/site-header'
import { SiteFooter } from '@/components/site-footer'
import { SmoothScroll } from '@/components/smooth-scroll'
import { NavProgress } from '@/components/nav-progress'
import { PwaRegister } from '@/components/pwa-register'
import './globals.css'

export const dynamic = 'force-dynamic'

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0c0e13' },
  ],
}
export async function generateMetadata(): Promise<Metadata> {
  const s = await settings()
  const lightIcon = s.icon || s.darkIcon || (demo ? brand.icon : undefined)
  const darkIcon = s.darkIcon || s.icon || (demo ? brand.darkIcon : undefined)
  const title = homeTitle(s, "en", demo)
  const description = searchDescription(s, demo)
  const base = siteUrl(s)
  return {
    metadataBase: new URL(base),
    alternates: {
      types: { 'application/rss+xml': '/rss.xml', 'application/atom+xml': '/atom.xml', 'application/feed+json': '/feed.json' },
    },
    title,
    description,
    manifest: '/manifest.webmanifest',
    appleWebApp: {
      capable: true,
      statusBarStyle: 'default',
      title: siteTitle(s, 'en', demo),
    },
    openGraph: { title, description, url: base, siteName: siteTitle(s, 'en', demo), type: 'website' },
    twitter: { card: 'summary', title, description },
    icons: {
      icon: [
        ...(lightIcon ? [{ url: lightIcon, media: '(prefers-color-scheme: light)' }] : []),
        ...(darkIcon ? [{ url: darkIcon, media: '(prefers-color-scheme: dark)' }] : []),
      ],
      apple: demo ? brand.touch : [],
    },
  }
}

export default async function FrontendLayout({ children }: { children: React.ReactNode }) {
  const s = await settings()
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning style={{
      '--brand-font': brand.font,
      '--light-accent': s.lightAccent || brand.light.accent,
      '--light-panel': brand.light.panel,
      '--light-end': brand.light.end,
      '--dark-accent': s.darkAccent || brand.dark.accent,
      '--dark-panel': brand.dark.panel,
      '--dark-end': brand.dark.end,
    } as React.CSSProperties}>
      <body data-hide-admin={s.hideAdminEntry ? 'true' : undefined} style={demo ? undefined : { paddingTop: 0 }}>
        <SiteProvider>
          <PublicOptions value={s} preset={demo}>
            <SiteHead demo={demo} lightIcon={s.icon || s.darkIcon || (demo ? brand.icon : undefined)}
              darkIcon={s.darkIcon || s.icon || (demo ? brand.darkIcon : undefined)} />
            <SmoothScroll />
            <PwaRegister />
            <Suspense fallback={null}><NavProgress /></Suspense>
            {demo ? <SiteHeader /> : <PlainHeader/>}
            {children}
            {demo ? <SiteFooter /> : <footer className="mx-auto max-w-6xl px-6 py-10">{s.copyright || s.organization} {s.email && <a href={'mailto:'+s.email}>{s.email}</a>}</footer>}
          </PublicOptions>
        </SiteProvider>
      </body>
    </html>
  )
}
