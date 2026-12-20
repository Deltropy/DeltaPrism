'use client'

import { useId } from 'react'
import './pending.css'

export function PageLoader() {
  const pattern = useId()
  return <div className="dp-wait" role="status" aria-label="加载中 / Loading">
    <svg viewBox="0 0 360 200" fill="none" stroke="currentColor" aria-hidden="true">
      <defs><pattern id={pattern} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
        <path d="M0 0V6" strokeWidth="1.4"/>
      </pattern></defs>
      <g className="dp-guides" strokeDasharray="3 5" opacity=".48">
        <path d="M12 100H348M180 10V190"/>
        <ellipse className="dp-ellipse" cx="180" cy="100" rx="119" ry="43" transform="rotate(-27 180 100)"/>
        <circle cx="180" cy="100" r="77"/>
      </g>
      <g className="dp-orbit">
        <circle cx="180" cy="23" r="4" fill="currentColor"/>
        <path className="dp-pulse" fill={`url(#${pattern})`} d="M180 40 Q182 97 239 100 Q182 103 180 160 Q178 103 121 100 Q178 97 180 40Z"/>
      </g>
    </svg>
    <span>Loading…</span>
  </div>
}

export function NewsSkeleton({ article = false }: { article?: boolean }) {
  return <div role="status" aria-label="加载文章 / Loading articles"
    className={'dp-placeholder mx-auto px-6 py-20 '+(article ? 'max-w-3xl' : 'max-w-6xl')}>
    <div className="h-12 w-2/3"/>
    <div className="mt-6 h-4 w-1/3"/>
    <div className="my-10 aspect-[3/1]"/>
    {article ? [100,92,98,72].map(width=><div key={width} className="mb-4 h-4" style={{width:width+'%'}}/>) :
      <section className="grid gap-6 sm:grid-cols-3">{[1,2,3].map(key=><div key={key} className="aspect-video"/>)}</section>}
  </div>
}
