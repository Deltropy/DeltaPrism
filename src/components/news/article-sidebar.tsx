'use client'

import { useEffect, useState, type ReactNode, type RefObject } from 'react'
import type { EditorialPost } from '@/lib/content/posts'
import { ReadingProgress } from './reading-progress'
import { ImageLightbox } from './image-lightbox'

export type SidebarAuthor = {
  id: number | string
  name: string
  position?: string | null
  listed?: boolean | null
  photo?: string | null
}

type Heading = { id: string; label: string; level: number }

function cleanHeadingText(node: HTMLElement): string {
  if (!node.querySelector('.katex-mathml, .sr-only')) {
    return (node.textContent || '').replace(/\s+/g, ' ').trim()
  }
  const clone = node.cloneNode(true) as HTMLElement
  clone.querySelectorAll('.katex-mathml, .sr-only').forEach((el) => el.remove())
  return (clone.textContent || '').replace(/\s+/g, ' ').trim()
}

export function ArticleSidebar({
  content,
  post,
  slug,
  authors,
  author,
  zh,
  extra,
}: {
  content: RefObject<HTMLElement | null>
  post?: EditorialPost
  slug?: string
  authors?: SidebarAuthor[]
  author?: string
  zh: boolean
  extra?: ReactNode
}) {
  const key = slug ?? post?.slug ?? ''
  const people = authors ?? post?.authors ?? []
  const fallbackAuthor = author ?? post?.author ?? ''

  const [headings, setHeadings] = useState<Heading[]>([])
  const [active, setActive] = useState('')

  useEffect(() => {
    const root = content.current
    if (!root) return
    let nodes: HTMLElement[] = []
    function highlight() {
      const current = nodes.filter((node) => node.getBoundingClientRect().top <= 120).at(-1)
      setActive(current?.id || nodes[0]?.id || '')
    }
    function collect() {
      nodes = Array.from(root!.querySelectorAll<HTMLElement>('h2,h3')).filter(
        (node) => cleanHeadingText(node).length > 0,
      )
      const used = new Set<string>()
      setHeadings(
        nodes.map((node, index) => {
          let id = node.id || 'section-' + (index + 1)
          while (used.has(id)) id += '-next'
          used.add(id)
          node.id = id
          node.style.scrollMarginTop = '92px'
          return { id, label: cleanHeadingText(node), level: Number(node.tagName[1]) }
        }),
      )
      highlight()
    }
    collect()
    const observer = new MutationObserver(collect)
    observer.observe(root, { childList: true, subtree: true, characterData: true })
    window.addEventListener('scroll', highlight, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', highlight)
    }
  }, [content, key, zh])

  const base = headings.length ? Math.min(...headings.map((item) => item.level)) : 2
  const title = zh ? '目录' : 'Contents'
  const links = (
    <nav aria-label={title} className="mt-3.5 grid gap-2 text-sm leading-snug">
      {headings.map((item) => (
        <a
          key={item.id}
          href={'#' + encodeURIComponent(item.id)}
          style={{ paddingInlineStart: Math.min(2, Math.max(0, item.level - base)) * 12 }}
          aria-current={active === item.id ? 'location' : undefined}
          className="line-clamp-2 py-0.5 text-[var(--dim)] transition-colors hover:text-[var(--accent)] aria-[current=location]:font-medium aria-[current=location]:text-[var(--accent)]"
        >
          {item.label}
        </a>
      ))}
    </nav>
  )

  return (
    <aside
      data-lenis-prevent
      className="relative z-0 min-w-0 space-y-6 [overflow-wrap:anywhere] lg:sticky lg:top-[calc(var(--header-h)+28px)] lg:max-h-[calc(100dvh-var(--header-h)-48px)] lg:overflow-y-auto lg:pr-3 lg:pb-6"
    >
      {(people.length > 0 || fallbackAuthor) && (
        <div>
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[var(--dim)]">
            {zh ? '作者' : people.length > 1 ? 'Authors' : 'Author'}
          </h2>
          {people.length > 0 ? (
            people.map((person) => (
              <div key={person.id} className="mb-3 flex items-center gap-3 last:mb-0">
                {person.photo && (
                  <img alt="" src={person.photo} className="size-9 shrink-0 rounded-full object-cover" />
                )}
                <div className="min-w-0">
                  {person.listed ? (
                    <a
                      className="text-sm font-medium hover:underline"
                      href={'/organization/members#member-' + person.id}
                    >
                      {person.name}
                    </a>
                  ) : (
                    <span className="text-sm font-medium">{person.name}</span>
                  )}
                  {person.position && (
                    <p className="text-xs text-[var(--dim)]">{person.position}</p>
                  )}
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm font-medium">{fallbackAuthor}</p>
          )}
        </div>
      )}

      {extra && <div className="border-t border-[var(--line)] pt-5">{extra}</div>}

      {!!headings.length && (
        <>
          <div className="hidden border-t border-[var(--line)] pt-5 lg:block">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--dim)]">{title}</h2>
            {links}
          </div>
          <details className="rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 lg:hidden">
            <summary className="cursor-pointer text-sm font-medium">{title}</summary>
            {links}
          </details>
        </>
      )}
      <ReadingProgress content={content} />
      <ImageLightbox content={content} zh={zh} />
    </aside>
  )
}
