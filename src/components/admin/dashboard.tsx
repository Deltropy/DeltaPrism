import Link from 'next/link'
import {
  ArrowUpRight,
  CornerUpRight,
  Download,
  FileText,
  FlaskConical,
  Images,
  KeyRound,
  LayoutTemplate,
  Link2,
  Mail,
  Megaphone,
  Plus,
  Rss,
  Send,
  Settings2,
  Sparkles,
  UserCheck,
  Users,
  Webhook,
} from 'lucide-react'
import type { Payload } from 'payload'
import { demo } from '@/lib/preset'
import { McpInfo } from './mcp-info'
import { VaultManager } from './vault-manager'
import { BackupRestore } from './backup-restore'
import './dashboard.css'

type Counts = {
  postsPublished: number
  postsDraft: number
  pages: number
  media: number
  announcements: number
  members: number
  subscribers: number
  users: number
  usersPending: number
  webhooks: number
}

async function loadCounts(payload?: Payload): Promise<Counts | null> {
  if (!payload) return null
  try {
    const [
      postsPublished,
      postsDraft,
      pages,
      media,
      announcements,
      members,
      subscribers,
      users,
      usersPending,
      webhooks,
    ] = await Promise.all([
      payload.count({ collection: 'posts', where: { _status: { equals: 'published' } }, overrideAccess: true }),
      payload.count({ collection: 'posts', where: { _status: { equals: 'draft' } }, overrideAccess: true }),
      payload.count({ collection: 'pages', overrideAccess: true }),
      payload.count({ collection: 'media', overrideAccess: true }),
      payload.count({ collection: 'announcements', overrideAccess: true }),
      payload.count({ collection: 'members', overrideAccess: true }),
      payload.count({ collection: 'subscribers', overrideAccess: true }),
      payload.count({ collection: 'users', overrideAccess: true }),
      payload.count({ collection: 'users', where: { approvalStatus: { equals: 'pending' } }, overrideAccess: true }),
      payload.count({ collection: 'webhooks', where: { active: { equals: true } }, overrideAccess: true }),
    ])
    return {
      postsPublished: postsPublished.totalDocs,
      postsDraft: postsDraft.totalDocs,
      pages: pages.totalDocs,
      media: media.totalDocs,
      announcements: announcements.totalDocs,
      members: members.totalDocs,
      subscribers: subscribers.totalDocs,
      users: users.totalDocs,
      usersPending: usersPending.totalDocs,
      webhooks: webhooks.totalDocs,
    }
  } catch {
    return null
  }
}

type TopItem = { title: string; href: string; views: number; kind: 'post' | 'study' }

async function loadTopContent(payload?: Payload): Promise<TopItem[]> {
  if (!payload) return []
  try {
    const [posts, studies] = await Promise.all([
      payload.find({
        collection: 'posts',
        where: { views: { greater_than: 0 } },
        sort: '-views',
        limit: 5,
        depth: 0,
        overrideAccess: true,
        select: { slug: true, title: true, views: true },
      }),
      payload.find({
        collection: 'studies',
        where: { views: { greater_than: 0 } },
        sort: '-views',
        limit: 5,
        depth: 0,
        overrideAccess: true,
        select: { slug: true, title: true, code: true, views: true },
      }),
    ])
    const items: TopItem[] = [
      ...posts.docs.map((d) => ({
        title: String((d as { title?: unknown }).title || d.slug),
        href: `/news/${d.slug}`,
        views: Number((d as { views?: number }).views || 0),
        kind: 'post' as const,
      })),
      ...studies.docs.map((d) => ({
        title: `${(d as { code?: string }).code || ''} ${String((d as { title?: unknown }).title || d.slug)}`.trim(),
        href: `/experiments/${d.slug}`,
        views: Number((d as { views?: number }).views || 0),
        kind: 'study' as const,
      })),
    ]
    return items.sort((a, b) => b.views - a.views).slice(0, 6)
  } catch {
    return []
  }
}

export async function Dashboard(props: { payload?: Payload; i18n?: { language?: string } }) {
  const [stats, topContent] = await Promise.all([loadCounts(props?.payload), loadTopContent(props?.payload)])
  const zh = (props?.i18n?.language || 'zh').startsWith('zh')
  const t = (cn: string, en: string) => (zh ? cn : en)

  const groups = [
    {
      title: t('内容', 'Content'),
      items: [
        {
          label: t('文章', 'Posts'),
          hint: t('新闻、草稿与多语言发布', 'Articles, drafts, and translations'),
          path: 'collections/posts',
          Icon: FileText,
          count: stats ? stats.postsPublished + stats.postsDraft : undefined,
        },
        {
          label: t('页面', 'Pages'),
          hint: demo
            ? t('组织页与开发者指南', 'Organization and developer guides')
            : t('自定义页面与开发者文档', 'Custom pages and developer docs'),
          path: 'collections/pages',
          Icon: LayoutTemplate,
          count: stats?.pages,
        },
        {
          label: t('实验报告', 'Studies'),
          hint: t('实验数据、指标图表与研究正文', 'Experiments, animated charts, and reports'),
          path: 'collections/studies',
          Icon: FlaskConical,
        },
        {
          label: t('媒体库', 'Media'),
          hint: t('图片、PDF 与附件', 'Images, PDFs, and files'),
          path: 'collections/media',
          Icon: Images,
          count: stats?.media,
        },
        {
          label: t('首页通知', 'Announcements'),
          hint: t('首页顶部公告与定时展示', 'Homepage banners and scheduling'),
          path: 'collections/announcements',
          Icon: Megaphone,
          count: stats?.announcements,
        },
      ],
    },
    {
      title: t('组织', 'Organization'),
      items: [
        {
          label: t('成员', 'Members'),
          hint: t('公开名录与文章署名', 'Public directory and post authors'),
          path: 'collections/members',
          Icon: Users,
          count: stats?.members,
        },
        {
          label: t('订阅列表', 'Subscribers'),
          hint: t('已提交的订阅邮箱', 'Mailing list addresses'),
          path: 'collections/subscribers',
          Icon: Mail,
          count: stats?.subscribers,
        },
        {
          label: t('账号', 'Users'),
          hint: t('角色权限与注册审批', 'Roles, approvals, and API keys'),
          path: 'collections/users',
          Icon: UserCheck,
          count: stats?.users,
        },
        {
          label: t('友情链接', 'Links'),
          hint: t('合作伙伴与友情链接', 'Partners and friend links'),
          path: 'collections/links',
          Icon: Link2,
        },
      ],
    },
    {
      title: t('设置与集成', 'Settings & Integrations'),
      items: [
        {
          label: t('站点设置', 'Site Settings'),
          hint: t('品牌、首页、导航与注册规则', 'Brand, homepage, navigation, sign-up'),
          path: 'globals/site-settings',
          Icon: Settings2,
        },
        {
          label: t('邮件推送', 'Email & SMTP'),
          hint: t('SMTP 发信与测试', 'SMTP delivery and test email'),
          path: 'globals/mail-settings',
          Icon: Send,
        },
        {
          label: 'Webhooks',
          hint: t('发布事件推送通道', 'Slack, Discord, Feishu, Telegram'),
          path: 'collections/webhooks',
          Icon: Webhook,
          count: stats?.webhooks,
        },
        {
          label: t('重定向规则', 'Redirects'),
          hint: t('管理旧路径 301/308 跳转', 'Manage 301/308 URL redirects'),
          path: 'collections/redirects',
          Icon: CornerUpRight,
        },
        {
          label: t('个人账号', 'Account & API Key'),
          hint: t('界面语言与 MCP API Key', 'Admin language and MCP API key'),
          path: 'account',
          Icon: KeyRound,
        },
      ],
    },
  ]

  return (
    <section className="dp-desk" aria-label={t('站点概览', 'Overview')}>
      <div className="dp-desk-hero">
        <div className="dp-desk-hero-title">
          <h2>{demo ? t('Deltropy 后台', 'Deltropy Admin') : t('站点后台', 'Site Admin')}</h2>
          <p>{t('管理内容、成员、订阅与外部集成。', 'Manage content, members, subscribers, and integrations.')}</p>
        </div>
        <div className="dp-desk-actions">
          <Link href="/console" className="dp-btn dp-btn-primary">
            <Sparkles size={15} />
            <span>{t('打开现代工作台', 'Modern Console')}</span>
          </Link>
          <Link href="/admin/collections/posts/create" className="dp-btn">
            <Plus size={15} />
            <span>{t('新建文章', 'New Post')}</span>
          </Link>
          <VaultManager />
          <a href="/api/admin/export" download className="dp-btn">
            <Download size={15} />
            <span>{t('导出备份', 'Export Backup')}</span>
          </a>
          <BackupRestore zh={zh} />
          <a href="/" target="_blank" rel="noopener noreferrer" className="dp-btn">
            <span>{t('访问网站', 'View Site')}</span>
            <ArrowUpRight size={15} />
          </a>
        </div>
      </div>

      {stats && (
        <div className="dp-stats" aria-label={t('统计', 'Metrics')}>
          <Link href="/admin/collections/posts" className="dp-stat">
            <span className="dp-stat-label">{t('已发布文章', 'Published Posts')}</span>
            <span className="dp-stat-val">{stats.postsPublished}</span>
            <span className="dp-stat-sub">{t(`草稿 ${stats.postsDraft}`, `${stats.postsDraft} drafts`)}</span>
          </Link>
          <Link href="/admin/collections/members" className="dp-stat">
            <span className="dp-stat-label">{t('成员', 'Members')}</span>
            <span className="dp-stat-val">{stats.members}</span>
            <span className="dp-stat-sub">{t('目录与作者', 'Directory & authors')}</span>
          </Link>
          <Link href="/admin/collections/subscribers" className="dp-stat">
            <span className="dp-stat-label">{t('订阅者', 'Subscribers')}</span>
            <span className="dp-stat-val">{stats.subscribers}</span>
            <span className="dp-stat-sub">{t('邮件通知', 'Email updates')}</span>
          </Link>
          <Link href="/admin/collections/users" className="dp-stat" data-alert={stats.usersPending > 0 ? 'true' : undefined}>
            <span className="dp-stat-label">{t('待审批', 'Pending Approval')}</span>
            <span className="dp-stat-val">{stats.usersPending}</span>
            <span className="dp-stat-sub">{t(`共 ${stats.users} 个账号`, `${stats.users} total users`)}</span>
          </Link>
          <Link href="/admin/collections/webhooks" className="dp-stat">
            <span className="dp-stat-label">{t('活跃 Webhook', 'Active Webhooks')}</span>
            <span className="dp-stat-val">{stats.webhooks}</span>
            <span className="dp-stat-sub">{t('事件推送', 'Event hooks')}</span>
          </Link>
        </div>
      )}

      <div className="dp-groups">
        {groups.map((group) => (
          <div key={group.title}>
            <h3 className="dp-group-title">{group.title}</h3>
            <div className="dp-desk-grid">
              {group.items.map(({ label, hint, path, Icon, count }) => (
                <Link key={path} href={'/admin/' + path} className="dp-card">
                  <div className="dp-card-top">
                    <span className="dp-card-icon">
                      <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
                    </span>
                    {typeof count === 'number' && <span className="dp-card-count">{count}</span>}
                  </div>
                  <strong>{label}</strong>
                  <small>{hint}</small>
                </Link>
              ))}
            </div>
          </div>
        ))}
      </div>

      {topContent.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <h3 className="dp-group-title">{t('热门阅读（无 Cookie 统计）', 'Top Content (Cookie-Free Views)')}</h3>
          <div className="dp-desk-grid">
            {topContent.map((item) => (
              <a key={item.href} href={item.href} target="_blank" rel="noopener noreferrer" className="dp-card">
                <div className="dp-card-top">
                  <span className="dp-card-count">{item.views}</span>
                </div>
                <strong>{item.title}</strong>
                <small>{item.kind === 'post' ? t('文章', 'Post') : t('实验报告', 'Study')}</small>
              </a>
            ))}
          </div>
        </div>
      )}

      <McpInfo />

      <div className="dp-feeds-bar" aria-label={t('订阅源', 'Feeds')}>
        <span>{t('订阅源：', 'Feeds:')}</span>
        <a href="/rss.xml" target="_blank" rel="noopener noreferrer"><Rss size={12} /> RSS</a>
        <a href="/atom.xml" target="_blank" rel="noopener noreferrer">Atom</a>
        <a href="/feed.json" target="_blank" rel="noopener noreferrer">JSON Feed</a>
        <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer">Sitemap</a>
      </div>
    </section>
  )
}
