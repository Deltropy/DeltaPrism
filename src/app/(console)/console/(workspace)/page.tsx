import React from 'react'
import { redirect } from 'next/navigation'
import { getConsoleSession } from '@/lib/console-auth'
import { DashboardView, type DashboardData } from '@/components/console/dashboard-view'

function loc(val: unknown): { en: string; zh: string } {
  if (typeof val === 'string') return { en: val, zh: val }
  if (val && typeof val === 'object') {
    const rec = val as Record<string, unknown>
    return {
      en: typeof rec.en === 'string' ? rec.en : '',
      zh: typeof rec['zh-CN'] === 'string' ? rec['zh-CN'] : '',
    }
  }
  return { en: '', zh: '' }
}

export default async function ConsoleDashboardPage() {
  const session = await getConsoleSession()
  if (!session) redirect('/console/login')
  const payload = session.payload

  const [
    postsPublished,
    postsDraft,
    momentsCount,
    subscribers,
    members,
    usersPending,
    media,
    webhooks,
    releases,
    recentPosts,
    recentMoments,
    topPosts,
    topStudies,
  ] = await Promise.all([
    payload.count({ collection: 'posts', where: { _status: { equals: 'published' } }, overrideAccess: true }),
    payload.count({ collection: 'posts', where: { _status: { equals: 'draft' } }, overrideAccess: true }),
    payload.count({ collection: 'moments', overrideAccess: true }).catch(() => ({ totalDocs: 0 })),
    payload.count({ collection: 'subscribers', where: { active: { equals: true } }, overrideAccess: true }),
    payload.count({ collection: 'members', overrideAccess: true }),
    payload.count({ collection: 'users', where: { approvalStatus: { equals: 'pending' } }, overrideAccess: true }),
    payload.count({ collection: 'media', overrideAccess: true }),
    payload.count({ collection: 'webhooks', where: { active: { equals: true } }, overrideAccess: true }),
    payload.count({ collection: 'landing-releases', overrideAccess: true }).catch(() => ({ totalDocs: 0 })),
    payload.find({
      collection: 'posts',
      locale: 'all',
      draft: true,
      depth: 0,
      limit: 6,
      sort: '-updatedAt',
      overrideAccess: true,
    }),
    payload
      .find({
        collection: 'moments',
        locale: 'all',
        depth: 0,
        limit: 4,
        sort: '-publishedAt',
        overrideAccess: true,
      })
      .catch(() => ({ docs: [] })),
    payload
      .find({
        collection: 'posts',
        where: { views: { greater_than: 0 }, _status: { equals: 'published' } },
        sort: '-views',
        limit: 6,
        depth: 0,
        overrideAccess: true,
        select: { slug: true, title: true, views: true },
      })
      .catch(() => ({ docs: [] })),
    payload
      .find({
        collection: 'studies',
        where: { views: { greater_than: 0 }, _status: { equals: 'published' } },
        sort: '-views',
        limit: 6,
        depth: 0,
        overrideAccess: true,
        select: { code: true, slug: true, title: true, views: true },
      })
      .catch(() => ({ docs: [] })),
  ])

  const data: DashboardData = {
    counts: {
      postsPublished: postsPublished.totalDocs,
      postsDraft: postsDraft.totalDocs,
      moments: momentsCount.totalDocs,
      subscribers: subscribers.totalDocs,
      members: members.totalDocs,
      usersPending: usersPending.totalDocs,
      media: media.totalDocs,
      webhooks: webhooks.totalDocs,
      releases: releases.totalDocs,
    },
    recentPosts: recentPosts.docs.map((p) => ({
      id: Number(p.id),
      slug: String(p.slug || ''),
      title: loc(p.title),
      status: p._status === 'published' ? 'published' : 'draft',
      updatedAt: p.updatedAt,
    })),
    recentMoments: recentMoments.docs.map((m) => ({
      id: Number(m.id),
      content: loc(m.content),
      pinned: Boolean(m.pinned),
      publishedAt: m.publishedAt || m.createdAt,
    })),
    topContent: [
      ...topPosts.docs.map(p => ({
        title: p.title || p.slug,
        href: `/news/${p.slug}`,
        views: p.views ?? 0,
        kind: 'post' as const,
      })),
      ...topStudies.docs.map(report => ({
        title: [report.code, report.title || report.slug].filter(Boolean).join(' '),
        href: `/experiments/${report.slug}`,
        views: report.views ?? 0,
        kind: 'study' as const,
      })),
    ].sort((a,b) => b.views - a.views).slice(0,6),
  }

  return <DashboardView data={data} />
}
