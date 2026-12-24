'use client'
import { ConfirmProvider } from './controls'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import {
  ArrowUpRight,
  Boxes,
  Database,
  FileText,
  Globe,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  Mail,
  Moon,
  PanelLeftClose,
  PenSquare,
  Plug,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  X,
} from 'lucide-react'
import { brand } from '@/config/brand'
import { SITE_CONFIG } from '@/config/site'
import { useSite } from '@/components/theme-provider'
import type { ConsoleUser } from '@/lib/console-auth'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

type NavItem = {
  href: string
  zh: string
  en: string
  icon: typeof LayoutDashboard
  group: 'main' | 'content' | 'growth' | 'system'
}

const NAV_ITEMS: NavItem[] = [
  { href: '/console', zh: '概览仪表盘', en: 'Overview', icon: LayoutDashboard, group: 'main' },
  { href: '/console/posts', zh: '文章写作台', en: 'Articles', icon: FileText, group: 'content' },
  { href: '/console/moments', zh: '动态瞬间', en: 'Moments', icon: Sparkles, group: 'content' },
  { href: '/console/library', zh:'内容与批量管理', en:'Library & bulk', icon:Database, group:'content' },
  { href: '/console/media', zh: '媒体库', en: 'Media', icon: Images, group: 'content' },
  { href: '/console/products', zh: '产品与落地页', en: 'Products', icon: Boxes, group: 'growth' },
  { href: '/console/newsletter', zh:'邮件简报', en:'Newsletter', icon:Mail, group:'growth' },
  { href: '/console/audience', zh: '成员与订阅', en: 'Audience', icon: Users, group: 'growth' },
  { href: '/console/integrations', zh: '集成与运维', en: 'Integrations', icon: Plug, group: 'system' },
  { href:'/console/security',zh:'账户安全',en:'Security',icon:ShieldCheck,group:'system' },
  { href: '/console/settings', zh: '站点与邮件设置', en: 'Settings', icon: Settings2, group: 'system' },
]

const GROUP_LABELS: Record<NavItem['group'], { zh: string; en: string }> = {
  main: { zh: '工作台', en: 'Workspace' },
  content: { zh: '内容创作', en: 'Content' },
  growth: { zh: '产品与受众', en: 'Products & Audience' },
  system: { zh: '系统与运维', en: 'System' },
}

const SIDEBAR_STORAGE_KEY = 'deltaprism:console-sidebar-collapsed'

export function ConsoleShell({
  user,
  children,
}: {
  user: ConsoleUser
  children: React.ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const { locale, setLocalePref, resolvedTheme, setThemePref } = useSite()
  const zh = locale.startsWith('zh')

  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [cmdOpen, setCmdOpen] = useState(false)
  const [cmdQuery, setCmdQuery] = useState('')
  const [cmdIndex, setCmdIndex] = useState(0)

  useEffect(() => {
    try {
      if (window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1') {
        setCollapsed(true)
      }
    } catch {}
  }, [])

  function toggleCollapsed(next: boolean) {
    setCollapsed(next)
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? '1' : '0')
    } catch {}
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCmdQuery('')
        setCmdIndex(0)
        setCmdOpen((v) => !v)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const isActive = (href: string) =>
    href === '/console' ? pathname === '/console' : pathname.startsWith(href) || (href==='/console/library' && pathname.startsWith('/console/fields/'))

  async function logout() {
    await fetch('/api/users/logout', { method: 'POST' }).catch(() => {})
    window.location.assign('/console/login')
  }

  const nav= NAV_ITEMS.filter(item=>!['/console/security','/console/newsletter'].includes(item.href) || user.role==='admin' || user.id===1)
  const cmdActions = [
    ...nav.map((item) => ({
      label: zh ? item.zh : item.en,
      sub: item.href,
      icon: item.icon,
      run: () => router.push(item.href),
    })),
    {
      label: zh ? '新建文章' : 'New article',
      sub: '/console/posts/new',
      icon: PenSquare,
      run: () => router.push('/console/posts/new'),
    },
    {
      label: zh ? '切换亮色 / 深色主题' : 'Toggle light / dark theme',
      sub: resolvedTheme,
      icon: resolvedTheme === 'dark' ? Sun : Moon,
      run: () => setThemePref(resolvedTheme === 'dark' ? 'light' : 'dark'),
    },
  ].filter((a) => !cmdQuery.trim() || `${a.label} ${a.sub}`.toLowerCase().includes(cmdQuery.trim().toLowerCase()))

  const activeCmdIndex = cmdActions.length > 0 ? Math.min(cmdIndex, cmdActions.length - 1) : 0
  const currentNav = NAV_ITEMS.find((item) => isActive(item.href))

  return (
    <div className="flex h-dvh w-full gap-0 overflow-hidden bg-[var(--c-sidebar)]/90 p-0 text-[var(--c-fg)] dark:bg-[#0d0e11] md:gap-2.5 md:p-2.5">
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/45 backdrop-blur-[2px] md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Floating Rounded-Rectangle Left Sidebar */}
      <aside
        className={cn(
          'flex h-full shrink-0 flex-col overflow-hidden border border-[var(--c-hairline)] bg-[var(--c-card)]/95 shadow-[0_2px_12px_rgba(0,0,0,0.04)] backdrop-blur-md transition-[width,transform] duration-200 dark:shadow-[0_6px_24px_rgba(0,0,0,0.35)]',
          'fixed inset-y-0 left-0 z-50 w-[min(272px,84vw)] rounded-r-2xl border-l-0 md:static md:inset-auto md:translate-x-0 md:rounded-2xl md:border',
          mobileOpen ? 'translate-x-0' : '-translate-x-[calc(100%+20px)]',
          collapsed ? 'md:w-[62px]' : 'md:w-[228px]',
        )}
      >
        {/* Brand Row */}
        <div
          className={cn(
            'flex h-13 shrink-0 items-center px-3',
            collapsed ? 'justify-center' : 'justify-between',
          )}
        >
          <button
            type="button"
            onClick={() => (collapsed ? toggleCollapsed(false) : router.push('/console'))}
            className={cn(
              'group flex cursor-pointer items-center gap-2.5 rounded-xl text-left transition-colors',
              collapsed && 'p-1.5 hover:bg-[var(--c-muted)]/80',
            )}
            title={collapsed ? (zh ? '展开侧边栏' : 'Expand sidebar') : SITE_CONFIG.platform}
          >
            <img
              src={resolvedTheme === 'dark' ? brand.darkLogo : brand.logo}
              alt=""
              width={24}
              height={24}
              className="h-6 w-6 shrink-0 transition-transform duration-150 group-hover:scale-105"
            />
            {!collapsed && (
              <div className="flex items-center gap-1.5">
                <span className="text-[14.5px] font-semibold tracking-tight text-[var(--c-fg)]">
                  {SITE_CONFIG.platform}
                </span>
                <span className="rounded bg-[var(--c-muted)] px-1.5 py-0.5 font-mono text-[9.5px] font-medium uppercase tracking-wider text-[var(--c-fg-muted)]">
                  Console
                </span>
              </div>
            )}
          </button>
          {!collapsed && (
            <button
              type="button"
              onClick={() => toggleCollapsed(true)}
              aria-label={zh ? '收起侧边栏' : 'Collapse sidebar'}
              title={zh ? '收起侧边栏' : 'Collapse sidebar'}
              className="hidden cursor-pointer rounded-lg p-1.5 text-[var(--c-fg-muted)] transition-colors hover:bg-[var(--c-muted)] hover:text-[var(--c-fg)] md:inline-flex"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
            className="inline-flex cursor-pointer rounded-lg p-1.5 text-[var(--c-fg-muted)] transition-colors hover:bg-[var(--c-muted)] hover:text-[var(--c-fg)] md:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Navigation Groups */}
        <nav className="flex-1 space-y-4 overflow-y-auto px-2 py-2">
          {(['main', 'content', 'growth', 'system'] as const).map((group) => {
            const items = nav.filter((i) => i.group === group)
            return (
              <div key={group} className="space-y-0.5">
                {!collapsed && (
                  <div className="mb-1 px-2.5 text-[10px] font-medium uppercase tracking-wider text-[var(--c-fg-muted)]">
                    {zh ? GROUP_LABELS[group].zh : GROUP_LABELS[group].en}
                  </div>
                )}
                {items.map((item) => {
                  const Icon = item.icon
                  const active = isActive(item.href)
                  const label = zh ? item.zh : item.en
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      title={collapsed ? label : undefined}
                      className={cn(
                        'relative flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-[13px] font-medium transition-all',
                        active
                          ? 'bg-[var(--c-muted)]/90 text-[var(--c-fg)] shadow-2xs'
                          : 'text-[var(--c-fg-secondary)] hover:bg-[var(--c-muted)]/50 hover:text-[var(--c-fg)]',
                        collapsed && 'justify-center px-0',
                      )}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      {!collapsed && <span className="truncate">{label}</span>}
                    </Link>
                  )
                })}
              </div>
            )
          })}
        </nav>

        {/* Bottom Utility & Profile Footer */}
        <div className="space-y-2 border-t border-[var(--c-hairline)] p-2.5">
          {collapsed ? (
            <div className="flex flex-col items-center gap-1">
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                title={zh ? '查看站点' : 'Live site'}
                className="inline-flex size-8 items-center justify-center rounded-lg text-[var(--c-fg-muted)] transition-colors hover:bg-[var(--c-muted)] hover:text-[var(--c-fg)]"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
              <a
                href="/console/fields/account"
                title={zh ? '账号与密钥' : 'Account & API keys'}
                className="inline-flex size-8 items-center justify-center rounded-lg text-[var(--c-fg-muted)] transition-colors hover:bg-[var(--c-muted)] hover:text-[var(--c-fg)]"
              >
                <Database className="h-3.5 w-3.5" />
              </a>
              <button
                type="button"
                onClick={logout}
                title={zh ? '退出登录' : 'Sign out'}
                aria-label={zh ? '退出登录' : 'Sign out'}
                className="inline-flex size-8 cursor-pointer items-center justify-center rounded-lg text-[var(--c-fg-muted)] transition-colors hover:bg-[var(--c-muted)] hover:text-[var(--c-fg)]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-1.5">
                <a
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--c-hairline)] bg-[var(--c-sidebar)]/70 px-2 py-1.5 text-[11.5px] font-medium text-[var(--c-fg-secondary)] transition-colors hover:border-[var(--c-hairline-strong)] hover:text-[var(--c-fg)]"
                >
                  <span>{zh ? '查看站点' : 'Live site'}</span>
                  <ArrowUpRight className="h-3 w-3" />
                </a>
                <a
                  href="/console/fields/account"
                  className="inline-flex items-center justify-center gap-1 rounded-lg border border-[var(--c-hairline)] bg-[var(--c-sidebar)]/70 px-2 py-1.5 text-[11.5px] font-medium text-[var(--c-fg-secondary)] transition-colors hover:border-[var(--c-hairline-strong)] hover:text-[var(--c-fg)]"
                >
                  <Database className="h-3 w-3" />
                  <span>{zh ? '个人账号' : 'Account'}</span>
                </a>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-[var(--c-hairline)] bg-[var(--c-sidebar)]/70 px-2 py-1.5">
                <div className="flex min-w-0 items-center gap-2">
                  <div className="relative flex size-7 shrink-0 items-center justify-center rounded-full bg-[var(--c-muted)] text-[11px] font-semibold text-[var(--c-fg)]">
                    {user.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={user.photo} alt="" className="size-7 rounded-full object-cover" />
                    ) : (
                      <span>{(user.name || user.email || 'A').slice(0, 2).toUpperCase()}</span>
                    )}
                    <span className="absolute -bottom-0.5 -right-0.5 size-2 rounded-full border-2 border-[var(--c-card)] bg-[var(--c-reused)]" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-[12px] font-medium text-[var(--c-fg)]">
                        {user.name || user.email}
                      </span>
                      <span className="shrink-0 rounded bg-[var(--c-muted)] px-1 py-0.2 font-mono text-[9.5px] uppercase text-[var(--c-fg-muted)]">
                        {user.role || 'staff'}
                      </span>
                    </div>
                    <div className="truncate text-[10.5px] text-[var(--c-fg-muted)]">{user.email}</div>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 shrink-0"
                  onClick={logout}
                  title={zh ? '退出登录' : 'Sign out'}
                  aria-label={zh ? '退出登录' : 'Sign out'}
                >
                  <LogOut className="h-3.5 w-3.5" />
                </Button>
              </div>
            </>
          )}
        </div>
      </aside>

      {/* Right Main Floating Workspace Container */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-none border-0 bg-[var(--c-canvas)] md:rounded-2xl md:border md:border-[var(--c-hairline)] md:shadow-[0_1px_6px_rgba(0,0,0,0.03)] md:dark:shadow-[0_6px_24px_rgba(0,0,0,0.3)]">
        {/* Crisp 48px Translucent Topbar */}
        <header className="shrink-0 border-b border-[var(--c-hairline)] bg-[var(--c-canvas)]/85 backdrop-blur-md">
          <div className="flex h-12 items-center justify-between gap-2 px-3 sm:px-4">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--c-fg-secondary)] transition-colors hover:bg-[var(--c-muted)] hover:text-[var(--c-fg)] md:hidden"
              >
                <Menu className="h-4 w-4" />
              </button>
              <span className="hidden text-xs text-[var(--c-fg-muted)] sm:inline">{SITE_CONFIG.platform}</span>
              <span className="hidden text-xs text-[var(--c-fg-muted)]/50 sm:inline">/</span>
              <h1 className="truncate text-[13px] font-semibold text-[var(--c-fg)]">
                {currentNav ? (zh ? currentNav.zh : currentNav.en) : 'Console'}
              </h1>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCmdQuery('')
                  setCmdIndex(0)
                  setCmdOpen(true)
                }}
                className="hidden h-7 cursor-pointer items-center gap-2 rounded-md border border-[var(--c-hairline)] bg-[var(--c-card)] px-2.5 text-xs text-[var(--c-fg-muted)] transition-colors hover:border-[var(--c-hairline-strong)] hover:text-[var(--c-fg)] sm:inline-flex"
              >
                <Search className="h-3.5 w-3.5" />
                <span>{zh ? '快速跳转...' : 'Quick jump...'}</span>
                <kbd className="rounded bg-[var(--c-muted)] px-1 py-0.5 font-mono text-[10px] text-[var(--c-fg-muted)]">
                  ⌘K
                </kbd>
              </button>
              <Button asChild size="sm" variant="primary">
                <Link href="/console/posts/new">
                  <PenSquare className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{zh ? '写文章' : 'New post'}</span>
                </Link>
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={() => setLocalePref(zh ? 'en' : 'zh-CN')}>
                <Globe className="h-3.5 w-3.5" />
                <span>{zh ? 'EN' : '中文'}</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                aria-label="Toggle theme"
                onClick={() => setThemePref(resolvedTheme === 'dark' ? 'light' : 'dark')}
              >
                {resolvedTheme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </Button>
            </div>
          </div>
        </header>

        {/* Scrollable Workspace Canvas */}
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto w-full max-w-[1320px] px-4 py-5 sm:px-6 sm:py-6"><ConfirmProvider>
            {['/console/posts','/console/media','/console/moments'].includes(pathname) &&
              <Link className="mb-3 inline-flex items-center gap-2 text-xs hover:underline" href={pathname.replace('/console/','/console/library/')}>
                <Database size={14}/>{zh?'批量管理':'Bulk manage'}
              </Link>}
            {children}</ConfirmProvider></div>
        </main>
      </div>

      {/* ⌘K Keyboard-Navigable Command Palette */}
      <Dialog open={cmdOpen} onOpenChange={setCmdOpen}>
        <DialogContent className="max-w-lg p-4">
          <DialogHeader className="mb-2">
            <DialogTitle className="text-sm">{zh ? '工作台命令面板' : 'Console Command Palette'}</DialogTitle>
          </DialogHeader>
          <Input
            autoFocus
            value={cmdQuery}
            onChange={(e) => {
              setCmdQuery(e.target.value)
              setCmdIndex(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                if (cmdActions.length > 0) setCmdIndex((i) => (i + 1) % cmdActions.length)
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                if (cmdActions.length > 0) setCmdIndex((i) => (i - 1 + cmdActions.length) % cmdActions.length)
              } else if (e.key === 'Enter' && cmdActions[activeCmdIndex]) {
                e.preventDefault()
                setCmdOpen(false)
                cmdActions[activeCmdIndex].run()
              }
            }}
            placeholder={zh ? '输入页面名称或操作（↑↓ 选择，↵ 回车跳转）...' : 'Type a page or action (↑↓ to select, ↵ to run)...'}
          />
          <div className="mt-3 max-h-72 space-y-0.5 overflow-y-auto">
            {cmdActions.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--c-fg-muted)]">
                {zh ? '没有匹配的快捷操作' : 'No matching commands'}
              </p>
            ) : (
              cmdActions.map((act, idx) => {
                const Icon = act.icon
                const highlighted = idx === activeCmdIndex
                return (
                  <button
                    key={act.label + act.sub}
                    type="button"
                    onMouseEnter={() => setCmdIndex(idx)}
                    onClick={() => {
                      setCmdOpen(false)
                      act.run()
                    }}
                    className={cn(
                      'flex w-full cursor-pointer items-center justify-between gap-3 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors',
                      highlighted ? 'bg-[var(--c-muted)] text-[var(--c-fg)]' : 'hover:bg-[var(--c-muted)]/60',
                    )}
                  >
                    <span className="flex items-center gap-2.5 font-medium text-[var(--c-fg)]">
                      <Icon className="h-4 w-4 text-[var(--c-fg-muted)]" />
                      {act.label}
                    </span>
                    <span className="flex items-center gap-2 font-mono text-[11px] text-[var(--c-fg-muted)]">
                      <span>{act.sub}</span>
                      {highlighted && (
                        <kbd className="rounded bg-[var(--c-card)] px-1 py-0.5 text-[10px]">↵</kbd>
                      )}
                    </span>
                  </button>
                )
              })
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
