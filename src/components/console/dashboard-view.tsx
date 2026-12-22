'use client'

import React from 'react'
import Link from 'next/link'
import {
  ArrowRight,
  Boxes,
  Eye,
  FileText,
  Images,
  Mail,
  PenSquare,
  Plug,
  Sparkles,
  UserCheck,
  Webhook,
} from 'lucide-react'
import { useSite } from '@/components/theme-provider'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PrismHeroArt } from './prism-hero-art'

export type DashboardData = {
  counts: {
    postsPublished: number
    postsDraft: number
    moments: number
    subscribers: number
    members: number
    usersPending: number
    media: number
    webhooks: number
    releases: number
  }
  topContent: Array<{ title: string; href: string; views: number; kind: 'post' | 'study' }>
  recentPosts: Array<{ id: number; slug: string; title: { en: string; zh: string }; status: string; updatedAt: string }>
  recentMoments: Array<{ id: number; content: { en: string; zh: string }; pinned: boolean; publishedAt: string }>
}

export function DashboardView({ data }: { data: DashboardData }) {
  const { locale } = useSite()
  const zh = locale.startsWith('zh')
  const c = data.counts

  const kpis = [
    {
      label: zh ? '已发布文章' : 'Published posts',
      value: c.postsPublished,
      sub: zh ? `${c.postsDraft} 篇草稿待整理` : `${c.postsDraft} drafts in progress`,
      href: '/console/posts',
      icon: FileText,
      accent: false,
    },
    {
      label: zh ? '动态瞬间' : 'Moments',
      value: c.moments,
      sub: zh ? '时间线与独立 RSS 源' : 'Timeline & standalone RSS',
      href: '/console/moments',
      icon: Sparkles,
      accent: true,
    },
    {
      label: zh ? '邮件订阅者' : 'Subscribers',
      value: c.subscribers,
      sub: zh ? `${c.members} 位公开团队成员` : `${c.members} public team profiles`,
      href: '/console/audience',
      icon: Mail,
      accent: false,
    },
    {
      label: zh ? '待审批账号' : 'Pending approvals',
      value: c.usersPending,
      sub: c.usersPending > 0 ? (zh ? '需要管理员审核' : 'Needs admin review') : zh ? '全部已处理' : 'All caught up',
      href: '/console/audience',
      icon: UserCheck,
      warn: c.usersPending > 0,
    },
  ]

  return (
    <div className="space-y-5">
      {/* Adaptive Light + Dark Optical Prism Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[var(--c-hairline)] bg-gradient-to-br from-white via-[#f7f9fd] to-[#eef3fb] text-[var(--c-fg)] shadow-[0_6px_26px_rgba(15,23,42,0.06)] dark:border-white/10 dark:from-[#090b0f] dark:via-[#06070a] dark:to-[#0c1018] dark:text-white dark:shadow-[0_10px_36px_rgba(0,0,0,0.5)]">
        {/* Subtle Ambient Spectrum Wash */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-[0.12] blur-[90px] dark:opacity-[0.18]"
          style={{
            background: 'conic-gradient(from 90deg at 50% 50%, #ef4444, #f59e0b, #10b981, #3b82f6, #8b5cf6, #ef4444)',
          }}
        />
        <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-[1.2fr_1fr]">
          <div className="relative z-10 space-y-3 p-5 sm:p-7">
            <h2 className="text-xl font-semibold tracking-tight text-[var(--c-fg)] sm:text-2xl dark:text-white">
              {zh ? 'DeltaPrism 内容与产品工作台' : 'DeltaPrism Content & Product Console'}
            </h2>
            <p className="max-w-lg text-xs leading-relaxed text-[var(--c-fg-secondary)] sm:text-[13px] dark:text-neutral-300">
              {zh
                ? '在一个高密度工作区中完成双语文章写作、动态瞬间发布、产品落地页编排、订阅者邮件触达与 55 项 MCP Agent 集成。'
                : 'Author bilingual articles, publish moments, orchestrate product landings, reach subscribers, and operate 55 built-in MCP tools in one workspace.'}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1.5">
              <Button asChild variant="primary" size="default" className="rounded-lg px-3.5 text-xs">
                <Link href="/console/posts/new">
                  <PenSquare className="h-3.5 w-3.5" />
                  <span>{zh ? '新建文章' : 'Write article'}</span>
                </Link>
              </Button>
              <Button
                asChild
                variant="secondary"
                size="default"
                className="rounded-lg px-3 text-xs dark:border-white/20 dark:bg-white/8 dark:text-white dark:hover:bg-white/15"
              >
                <Link href="/console/products">
                  <Boxes className="h-3.5 w-3.5" />
                  <span>{zh ? '产品与首页风格' : 'Products & layout'}</span>
                </Link>
              </Button>
              <Button
                asChild
                variant="ghost"
                size="default"
                className="rounded-lg border border-[var(--c-hairline)] bg-[var(--c-card)]/60 px-3 text-xs text-[var(--c-fg-secondary)] hover:bg-[var(--c-card)] hover:text-[var(--c-fg)] dark:border-white/15 dark:bg-transparent dark:text-neutral-200 dark:hover:bg-white/10 dark:hover:text-white"
              >
                <Link href="/console/integrations">
                  <Plug className="h-3.5 w-3.5" />
                  <span>{zh ? 'MCP 与集成' : 'MCP & Ops'}</span>
                </Link>
              </Button>
            </div>
          </div>

          <div className="relative z-10 flex items-center justify-center px-4 pb-4 md:py-3 md:pr-6">
            <PrismHeroArt className="h-auto w-full max-w-[230px] sm:max-w-[320px]" />
          </div>
        </div>
      </section>

      {/* 4 Precision KPI Cards (tabular-nums) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map((item) => {
          const Icon = item.icon
          return (
            <Link key={item.label} href={item.href} className="group block">
              <Card className="h-full p-3.5 transition-colors hover:border-[var(--c-hairline-strong)] hover:bg-[var(--c-elevated)]/60 sm:p-4">
                <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--c-fg-muted)] sm:text-xs">
                  <span className="truncate">{item.label}</span>
                  <Icon
                    className={`h-3.5 w-3.5 shrink-0 ${
                      item.warn
                        ? 'text-[var(--c-inserted)]'
                        : item.accent
                          ? 'text-[var(--c-reused)]'
                          : 'text-[var(--c-fg-muted)]'
                    }`}
                  />
                </div>
                <div className="mt-2 flex items-baseline gap-1.5 font-mono tabular-nums">
                  <span
                    className={`text-xl font-semibold sm:text-2xl ${
                      item.warn ? 'text-[var(--c-inserted)]' : 'text-[var(--c-fg)]'
                    }`}
                  >
                    {item.value}
                  </span>
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px] leading-snug text-[var(--c-fg-muted)]">
                  <span className="truncate">{item.sub}</span>
                  <ArrowRight className="h-3 w-3 shrink-0 opacity-0 transition-all duration-150 group-hover:translate-x-0.5 group-hover:opacity-100" />
                </div>
              </Card>
            </Link>
          )
        })}
      </div>

      {/* Compact Secondary Operations Strip */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {[
          { href: '/console/media', icon: Images, label: zh ? '媒体资源文件' : 'Media assets', value: c.media },
          { href: '/console/integrations', icon: Webhook, label: zh ? '活跃 Webhook' : 'Active webhooks', value: c.webhooks },
          { href: '/console/products', icon: Boxes, label: zh ? '独立落地页版本' : 'Landing builds', value: c.releases },
        ].map((row) => {
          const Icon = row.icon
          return (
            <Link key={row.label} href={row.href}>
              <Card className="flex items-center justify-between px-4 py-2.5 transition-colors hover:border-[var(--c-hairline-strong)] hover:bg-[var(--c-elevated)]/60">
                <span className="flex items-center gap-2 text-xs font-medium text-[var(--c-fg-secondary)]">
                  <Icon className="h-3.5 w-3.5 text-[var(--c-fg-muted)]" />
                  <span>{row.label}</span>
                </span>
                <Badge variant="secondary" className="font-mono tabular-nums">
                  {row.value}
                </Badge>
              </Card>
            </Link>
          )
        })}
      </div>

      {/* Recent Activity Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b border-[var(--c-hairline)] px-4 py-3">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-[var(--c-fg-muted)]" />
              <h3 className="text-[13px] font-semibold text-[var(--c-fg)]">
                {zh ? '最近编辑的文章' : 'Recent articles'}
              </h3>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/console/posts">
                <span>{zh ? '全部文章' : 'All posts'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          {data.recentPosts.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-[var(--c-fg-muted)]">
              {zh ? '暂无文章，点击右上角新建第一篇吧。' : 'No articles yet.'}
            </div>
          ) : (
            <div className="divide-y divide-[var(--c-hairline)]">
              {data.recentPosts.map((post) => (
                <Link
                  key={post.id}
                  href={`/console/posts/${post.id}`}
                  className="flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-[var(--c-elevated)]/60"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-medium text-[var(--c-fg)]">
                      {(zh ? post.title.zh || post.title.en : post.title.en || post.title.zh) || post.slug}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 font-mono text-[10.5px] text-[var(--c-fg-muted)]">
                      <span className="truncate">/news/{post.slug}</span>
                      <span>·</span>
                      <span className="shrink-0">{post.updatedAt.slice(0, 10)}</span>
                    </div>
                  </div>
                  <Badge variant={post.status === 'published' ? 'success' : 'secondary'}>
                    {post.status === 'published' ? (zh ? '已发布' : 'Published') : zh ? '草稿' : 'Draft'}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--c-hairline)] px-4 py-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-[var(--c-fg-muted)]" />
              <h3 className="text-[13px] font-semibold text-[var(--c-fg)]">
                {zh ? '最新动态瞬间' : 'Recent moments'}
              </h3>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/console/moments">
                <span>{zh ? '管理' : 'Manage'}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>

          {data.recentMoments.length === 0 ? (
            <div className="px-4 py-10 text-center text-xs text-[var(--c-fg-muted)]">
              {zh ? '暂无动态，点击「管理」发第一条吧。' : 'No moments posted yet.'}
            </div>
          ) : (
            <div className="divide-y divide-[var(--c-hairline)]">
              {data.recentMoments.map((m) => (
                <div key={m.id} className="px-4 py-3">
                  <p className="line-clamp-2 text-xs leading-relaxed text-[var(--c-fg)]">
                    {(zh ? m.content.zh || m.content.en : m.content.en || m.content.zh) || '—'}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2 font-mono text-[10.5px] text-[var(--c-fg-muted)]">
                    <span>{m.publishedAt.slice(0, 10)}</span>
                    {m.pinned && <Badge variant="warning">{zh ? '置顶' : 'Pinned'}</Badge>}
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Top Content (when view counts exist) */}
      {data.topContent.length > 0 && (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-[var(--c-hairline)] px-4 py-3">
            <div className="flex items-center gap-2">
              <Eye className="h-4 w-4 text-[var(--c-fg-muted)]" />
              <h3 className="text-[13px] font-semibold text-[var(--c-fg)]">
                {zh ? '热门阅读（无 Cookie 统计）' : 'Top Content (Cookie-Free Views)'}
              </h3>
            </div>
          </div>
          <div className="divide-y divide-[var(--c-hairline)]">
            {data.topContent.map((item) => (
              <a
                key={item.href}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 px-4 py-2.5 transition-colors hover:bg-[var(--c-elevated)]/60"
              >
                <span className="truncate text-[13px] font-medium text-[var(--c-fg)]">{item.title}</span>
                <span className="font-mono text-xs text-[var(--c-fg-muted)] tabular-nums">
                  {item.views} {zh ? '阅读' : 'views'}
                </span>
              </a>
            ))}
          </div>
        </Card>
      )}
    </div>
  )
}
