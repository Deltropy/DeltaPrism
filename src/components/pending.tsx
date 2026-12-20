'use client'

import { useId } from 'react'
import './pending.css'

export function PageLoader() {
  const pattern = useId()
  return (
    <div className="dp-wait" role="status" aria-label="加载中 / Loading">
      <svg viewBox="0 0 360 200" fill="none" stroke="currentColor" aria-hidden="true">
        <defs>
          <pattern id={pattern} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
            <path d="M0 0V6" strokeWidth="1.4" />
          </pattern>
        </defs>
        <g className="dp-guides" strokeDasharray="3 5" opacity=".48">
          <path d="M12 100H348M180 10V190" />
          <ellipse className="dp-ellipse" cx="180" cy="100" rx="119" ry="43" transform="rotate(-27 180 100)" />
          <circle cx="180" cy="100" r="77" />
        </g>
        <g className="dp-orbit">
          <circle cx="180" cy="23" r="4" fill="currentColor" />
          <path
            className="dp-pulse"
            fill={`url(#${pattern})`}
            d="M180 40 Q182 97 239 100 Q182 103 180 160 Q178 103 121 100 Q178 97 180 40Z"
          />
        </g>
      </svg>
      <span>Loading…</span>
    </div>
  )
}

export function ArticleBodySkeleton() {
  return (
    <div className="dp-placeholder space-y-4 py-4" role="status" aria-label="加载正文 / Loading content">
      {[100, 94, 88, 96, 72].map((w, i) => (
        <div key={i} className="h-4" style={{ width: `${w}%` }} />
      ))}
      <div className="my-6 h-40 w-full" />
      {[92, 98, 84, 65].map((w, i) => (
        <div key={`b-${i}`} className="h-4" style={{ width: `${w}%` }} />
      ))}
    </div>
  )
}

export function NewsSkeleton({ article = false }: { article?: boolean }) {
  if (article) {
    return (
      <main
        role="status"
        aria-label="加载文章 / Loading article"
        className="dp-placeholder mx-auto grid max-w-6xl items-start gap-8 px-5 py-12 lg:grid-cols-[minmax(0,1fr)_240px] lg:gap-16 lg:py-20"
      >
        <div className="min-w-0 !bg-transparent !opacity-100">
          <div className="h-4 w-28" />
          <div className="mt-8 flex gap-3 !bg-transparent !opacity-100">
            <div className="h-3.5 w-16" />
            <div className="h-3.5 w-24" />
            <div className="h-3.5 w-16" />
          </div>
          <div className="mt-4 h-12 w-4/5" />
          <div className="mt-3 h-12 w-3/5" />
          <div className="mt-6 h-5 w-full" />
          <div className="mt-2 h-5 w-4/5" />
          <div className="mt-10 aspect-[2/1] w-full !rounded-2xl" />
          <div className="mt-10 space-y-4 !bg-transparent !opacity-100">
            {[100, 94, 97, 85, 92, 74].map((w, idx) => (
              <div key={idx} className="h-4" style={{ width: `${w}%` }} />
            ))}
          </div>
        </div>
        <aside className="hidden space-y-4 lg:block">
          <div className="h-4 w-20" />
          <div className="h-3.5 w-40" />
          <div className="h-3.5 w-36" />
          <div className="h-3.5 w-44" />
          <div className="h-3.5 w-28" />
        </aside>
      </main>
    )
  }

  return (
    <main
      role="status"
      aria-label="加载文章 / Loading articles"
      className="dp-placeholder mx-auto max-w-[1360px] px-4 py-14 sm:px-6 sm:py-20 lg:px-8"
    >
      <div className="h-14 w-64" />
      <div className="mt-8 flex gap-2 !bg-transparent !opacity-100">
        {[72, 96, 88, 104].map((w, i) => (
          <div key={i} className="h-8 !rounded-full" style={{ width: `${w}px` }} />
        ))}
      </div>
      <div className="mt-8 aspect-[16/6] w-full !rounded-[28px]" />
      <section className="mt-10 grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((key) => (
          <div key={key} className="space-y-3 !bg-transparent !opacity-100">
            <div className="aspect-[16/10] w-full !rounded-[22px]" />
            <div className="h-3.5 w-28" />
            <div className="h-6 w-4/5" />
            <div className="h-4 w-full" />
          </div>
        ))}
      </section>
    </main>
  )
}
