'use client'

import { useOptions } from '@/components/site-options'
import './navigation.css'
import { AnimatePresence } from 'motion/react'
import { NavigationPanel } from './navigation-panel'
import { BrandMark } from './brand-mark'
import React, { useEffect, useRef, useState } from 'react'
import { ArticleLink as Link } from '@/components/news/article-link'
import { Menu, X } from 'lucide-react'
import { Preferences } from './preferences'
import { usePathname } from 'next/navigation'
import { repositoryFor, SITE_CONFIG, type NavGroupConfig } from '@/config/site'
import { useSite } from './theme-provider'
import { CommandSearch } from './command-search'

export function SiteHeader() {
  const { locale } = useSite()
  const pathname = usePathname()
  const isZh = locale.startsWith('zh')
  const { s, groups } = useOptions()
  const [openMenu, setOpenMenu] = useState<NavGroupConfig['id'] | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const active = groups.find(group => group.id === openMenu)
  const close = () => {
    setOpenMenu(null)
    setMobileOpen(false)
  }

  useEffect(() => {
    const syncScroll = () => {
      const ocean = document.querySelector('.ocean-hero')
      const overWater = ocean && ocean.getBoundingClientRect().bottom > 70 &&
        !document.querySelector('.door-track[data-finished]')
      if ((overWater && window.scrollY < window.innerHeight * .74) || window.scrollY <= 8) {
        delete document.documentElement.dataset.scrolled
      } else document.documentElement.dataset.scrolled = 'true'
    }
    syncScroll()
    window.addEventListener('scroll', syncScroll, { passive: true })

    window.addEventListener('resize', syncScroll)
    return () => {
      window.removeEventListener('scroll', syncScroll)
      window.removeEventListener('resize', syncScroll)
    }
  }, [pathname])

  useEffect(() => {
    const media = matchMedia('(min-width: 1024px)')
    media.addEventListener('change', close)
    return () => media.removeEventListener('change', close)
  }, [])

  useEffect(() => {
    if (!active && !mobileOpen) return
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (active) trigger.current?.focus()
        close()
      }
    }
    const outside = (event: PointerEvent) => {
      if (event.target instanceof Element && !event.target.closest('.dp-header')) close()
    }
    document.addEventListener('keydown', dismiss)
    document.addEventListener('pointerdown', outside)
    return () => {
      document.removeEventListener('keydown', dismiss)
      document.removeEventListener('pointerdown', outside)
    }
  }, [active, mobileOpen])

  return (
    <header className="dp-header" data-expanded={!!active || mobileOpen}
      onMouseLeave={() => setOpenMenu(null)}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) close() }}>
      <div className="dp-nav-row">
        <Link href="/" className="flex items-center gap-2 justify-self-start" onClick={close}
          onMouseEnter={() => setOpenMenu(null)}>
          <BrandMark size={32} decorative />
          <span className="text-[20px] font-semibold tracking-[-.025em]">{s.organization || SITE_CONFIG.organization}</span>
        </Link>
        <nav className="hidden h-full items-center gap-6 lg:flex xl:gap-9" aria-label="Primary">
          {groups.map(group => (
            <button type="button" className="h-full whitespace-nowrap text-[15px] font-medium"
              key={group.id} aria-expanded={group.id === openMenu}
              aria-controls={group.id === openMenu ? `nav-${group.id}` : undefined}
              onMouseEnter={e => {
                if (document.activeElement?.matches('[role=combobox][aria-expanded=true]')) e.currentTarget.focus()
                trigger.current = e.currentTarget
                setOpenMenu(group.id)
              }}
              onClick={e => {
                trigger.current = e.currentTarget
                setOpenMenu(openMenu === group.id && e.detail === 0 ? null : group.id)
              }}
              onKeyDown={e => {
                if (e.key !== 'ArrowDown') return
                e.preventDefault()
                trigger.current = e.currentTarget
                setOpenMenu(group.id)
                requestAnimationFrame(() => document.querySelector<HTMLElement>('.dp-panel a')?.focus())
              }}>
              {group.label[locale]}
            </button>
          ))}
          <AnimatePresence>{active && <NavigationPanel group={active} close={close} />}</AnimatePresence>
        </nav>
        <div className="dp-tools flex items-center justify-self-end "
          onMouseEnter={() => setOpenMenu(null)} onFocus={e => { if (!e.target.closest('[aria-label=Menu]')) close() }}>
          <CommandSearch />

          <Preferences />

          <a
            href={repositoryFor(pathname, s.repository)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub"
            title="GitHub"
            className="grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-[var(--panel)]"
          >
            <img src="/github.svg" alt="" width={20} height={20} className="dp-invert-dark" />
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-expanded={mobileOpen}
            aria-label="Menu"
            className="grid h-9 w-9 place-items-center rounded-full transition-colors hover:bg-[var(--panel)] lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Drawer */}
      {mobileOpen && (
        <div data-lenis-prevent className="max-h-[calc(100dvh-54px)] overflow-y-auto border-t border-[var(--line)] bg-[var(--surface)] px-4 py-4 lg:hidden">
          <div className="space-y-5">
            {groups.map((group) => (
              <div key={group.id}>
                <div className="dp-kicker mb-2 text-[var(--dim)]">{group.label[locale]}</div>
                <div className="grid gap-1">
                  {group.items.map((item) => {
                    const title = isZh ? item.label.zh : item.label.en
                    if (item.external) {
                      return (
                        <a
                          key={item.href + title}
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setMobileOpen(false)}
                          className="rounded-xl px-3 py-2 text-sm font-medium hover:bg-[var(--panel)]"
                        >
                          {title}
                        </a>
                      )
                    }
                    return (
                      <Link
                        key={item.href + title}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className="rounded-xl px-3 py-2 text-sm font-medium hover:bg-[var(--panel)]"
                      >
                        {title}
                      </Link>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </header>
  )
}
