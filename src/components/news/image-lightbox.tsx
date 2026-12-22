'use client'

import { useEffect, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react'

type LightboxItem = { src: string; alt: string }

export function ImageLightbox({
  content,
  zh,
}: {
  content: RefObject<HTMLElement | null>
  zh: boolean
}) {
  const [items, setItems] = useState<LightboxItem[]>([])
  const [index, setIndex] = useState<number | null>(null)
  const [zoomed, setZoomed] = useState(false)

  useEffect(() => {
    const root = content.current
    if (!root) return

    const markImages = () => {
      root.querySelectorAll<HTMLImageElement>('img').forEach((img) => {
        if (img.closest('a') || img.dataset.noLightbox === 'true') return
        img.style.cursor = 'zoom-in'
      })
    }
    markImages()
    const observer = new MutationObserver(markImages)
    observer.observe(root, { childList: true, subtree: true })

    const onClick = (event: MouseEvent) => {
      const target = event.target
      if (!(target instanceof HTMLImageElement)) return
      if (target.closest('a') || target.dataset.noLightbox === 'true') return
      const imgs = Array.from(root.querySelectorAll<HTMLImageElement>('img')).filter(
        (img) => !img.closest('a') && img.dataset.noLightbox !== 'true' && Boolean(img.currentSrc || img.src),
      )
      const hit = imgs.indexOf(target)
      if (hit < 0) return
      event.preventDefault()
      setItems(imgs.map((img) => ({ src: img.currentSrc || img.src, alt: img.alt || '' })))
      setIndex(hit)
      setZoomed(false)
    }

    root.addEventListener('click', onClick)
    return () => {
      observer.disconnect()
      root.removeEventListener('click', onClick)
    }
  }, [content])

  useEffect(() => {
    if (index === null) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIndex(null)
      else if (event.key === 'ArrowRight' && items.length > 1) {
        setZoomed(false)
        setIndex((i) => (i === null ? null : (i + 1) % items.length))
      } else if (event.key === 'ArrowLeft' && items.length > 1) {
        setZoomed(false)
        setIndex((i) => (i === null ? null : (i - 1 + items.length) % items.length))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [index, items.length])

  if (index === null || !items[index] || typeof document === 'undefined') return null
  const current = items[index]
  const multi = items.length > 1

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={zh ? '图片预览' : 'Image preview'}
      className="fixed inset-0 z-[60] flex flex-col bg-black/88 text-white backdrop-blur-md"
      onClick={(event) => {
        if (event.target === event.currentTarget) setIndex(null)
      }}
    >
      <div className="flex items-center justify-between gap-4 px-5 py-3.5 text-xs text-white/80">
        <span className="truncate">
          {multi ? `${index + 1} / ${items.length}` : ''}
          {current.alt ? `${multi ? ' · ' : ''}${current.alt}` : ''}
        </span>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            aria-label={zoomed ? (zh ? '缩小' : 'Zoom out') : (zh ? '放大' : 'Zoom in')}
            onClick={() => setZoomed((v) => !v)}
            className="inline-flex size-9 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
          >
            {zoomed ? <ZoomOut className="h-4 w-4" /> : <ZoomIn className="h-4 w-4" />}
          </button>
          <button
            type="button"
            aria-label={zh ? '关闭预览' : 'Close preview'}
            onClick={() => setIndex(null)}
            className="inline-flex size-9 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        className="relative flex flex-1 items-center justify-center overflow-auto p-4 sm:p-8"
        onClick={(event) => {
          if (event.target === event.currentTarget) setIndex(null)
        }}
      >
        {multi && (
          <button
            type="button"
            aria-label={zh ? '上一张' : 'Previous image'}
            onClick={() => {
              setZoomed(false)
              setIndex((index - 1 + items.length) % items.length)
            }}
            className="fixed left-4 top-1/2 z-10 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/12 text-white backdrop-blur-sm transition-colors hover:bg-white/24"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        )}

        <img
          src={current.src}
          alt={current.alt}
          onClick={() => setZoomed((v) => !v)}
          className={
            'rounded-xl bg-white/5 shadow-2xl transition-transform duration-200 ' +
            (zoomed
              ? 'max-h-none max-w-none cursor-zoom-out scale-[1.55]'
              : 'max-h-[82vh] max-w-[90vw] cursor-zoom-in object-contain')
          }
        />

        {multi && (
          <button
            type="button"
            aria-label={zh ? '下一张' : 'Next image'}
            onClick={() => {
              setZoomed(false)
              setIndex((index + 1) % items.length)
            }}
            className="fixed right-4 top-1/2 z-10 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/12 text-white backdrop-blur-sm transition-colors hover:bg-white/24"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        )}
      </div>
    </div>,
    document.body,
  )
}
