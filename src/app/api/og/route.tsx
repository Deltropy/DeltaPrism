import { ImageResponse } from 'next/og'
import { brand } from '@/config/brand'

export const runtime = 'nodejs'

function pick(url: URL, key: string, fallback: string, max: number): string {
  const val = (url.searchParams.get(key) || '').replace(/\s+/g, ' ').trim()
  return (val || fallback).slice(0, max)
}

export async function GET(request: Request) {
  const url = new URL(request.url)
  const title = pick(url, 'title', brand.name, 120)
  const category = pick(url, 'category', '', 40)
  const author = pick(url, 'author', '', 50)
  const site = pick(url, 'site', brand.name, 40)
  const rawAccent = url.searchParams.get('accent') || ''
  const accent = /^#[0-9a-fA-F]{6}$/.test(rawAccent) ? rawAccent : brand.dark.accent

  const titleSize = title.length > 68 ? 44 : title.length > 40 ? 54 : 64

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px 72px',
          backgroundColor: '#0c0e13',
          backgroundImage: `radial-gradient(circle at 86% 14%, ${accent}38 0%, transparent 48%), radial-gradient(circle at 12% 88%, ${accent}22 0%, transparent 45%)`,
          color: '#f4f6ff',
          fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        }}
      >
        {/* Top bar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 14,
                height: 14,
                borderRadius: 999,
                backgroundColor: accent,
              }}
            />
            <span style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-0.02em' }}>{site}</span>
          </div>
          {category ? (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                padding: '8px 18px',
                borderRadius: 999,
                border: `1px solid ${accent}66`,
                backgroundColor: `${accent}1e`,
                color: accent,
                fontSize: 20,
                fontWeight: 500,
              }}
            >
              {category}
            </div>
          ) : null}
        </div>

        {/* Center title */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 20,
            maxWidth: 1020,
          }}
        >
          <div
            style={{
              fontSize: titleSize,
              fontWeight: 600,
              lineHeight: 1.18,
              letterSpacing: '-0.025em',
              color: '#ffffff',
            }}
          >
            {title}
          </div>
        </div>

        {/* Bottom metadata bar */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderTop: '1px solid rgba(148, 163, 184, 0.22)',
            paddingTop: 24,
            fontSize: 22,
            color: '#b3bed3',
          }}
        >
          <span>{author || site}</span>
          <span style={{ color: accent }}>DeltaPrism</span>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      headers: {
        'Cache-Control': 'public, max-age=3600, s-maxage=86400',
      },
    },
  )
}
