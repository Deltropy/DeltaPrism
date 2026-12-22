import React from 'react'
import type { Metadata } from 'next'
import { brand } from '@/config/brand'
import { SiteProvider } from '@/components/theme-provider'
import '../(frontend)/globals.css'
import './console.css'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Console — DeltaPrism',
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: brand.icon, media: '(prefers-color-scheme: light)' },
      { url: brand.darkIcon, media: '(prefers-color-scheme: dark)' },
    ],
    apple: brand.touch,
  },
}

export default function ConsoleRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="zh-CN"
      suppressHydrationWarning
      style={
        {
          '--brand-font': brand.font,
          '--light-accent': brand.light.accent,
          '--light-panel': brand.light.panel,
          '--light-end': brand.light.end,
          '--dark-accent': brand.dark.accent,
          '--dark-panel': brand.dark.panel,
          '--dark-end': brand.dark.end,
        } as React.CSSProperties
      }
    >
      <body style={{ paddingTop: 0 }} className="dp-console-root min-h-screen antialiased">
        <SiteProvider>{children}</SiteProvider>
      </body>
    </html>
  )
}
