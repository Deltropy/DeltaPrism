'use client'

import React from 'react'
import { useSite } from '@/components/theme-provider'
import { SITE_CONFIG } from '@/config/site'
import { ProductShell } from '@/components/landing/product-shell'
import type { ChangelogEntry } from '@/lib/changelog-parser'

const COMPOSE = `pnpm install --frozen-lockfile
cp .env.example .env
# Configure POSTGRES_PASSWORD, DATABASE_URL and PAYLOAD_SECRET
docker compose up -d --wait postgres
pnpm seed
docker compose up -d --build web`

const DEV = `pnpm install
pnpm dev`

const PRISM_CHANGELOG_RAW = 'https://raw.githubusercontent.com/Deltropy/DeltaPrism/main/CHANGELOG.md'
const PRISM_LINK_BASE = 'https://github.com/Deltropy/DeltaPrism/blob/main/'

export default function DeltaPrismProductContent({
  changelogEntries,
}: {
  changelogEntries: ChangelogEntry[]
}) {
  const { locale, t } = useSite()
  const isZh = locale.startsWith('zh')

  return (
    <ProductShell
      title="DeltaPrism"
      lede={isZh
        ? '让官网、产品页和动态共用一套发布流程。用可视化后台编辑页面，再把更新交到读者手中。'
        : 'Give your site, product pages and newsroom one home. Compose a page in the editor and share updates with your readers.'}
      kind="prism"
      actions={[
        {
          href: SITE_CONFIG.githubRepo,
          label: isZh ? '查看仓库' : 'View the repository',
          external: true,
        },
        { href: '/console', label: isZh ? '打开内容后台' : 'Open Console' },
        { href: '/news', label: isZh ? '阅读资讯' : 'Read the briefing' },
      ]}
      example={{
        heading: isZh ? '发布一次产品更新' : 'Publish a product update',
        steps: [
          {
            title: isZh ? '起草' : 'Draft',
            body: isZh ? '在 Posts 中新建文章，填写标题和网址路径。用 Markdown 或富文本写好更新说明并保存草稿。' : 'Create a post, choose a slug, and draft the update in Markdown or the rich text editor.',
          },
          {
            title: isZh ? '上线' : 'Publish',
            body: isZh ? '发布后在资讯页打开文章。保留 /news/ 下的文章路径，修订后仍可使用原链接。' : 'Publish the article at /news/ followed by its slug. Keep the same link when you revise it.',
          },
          {
            title: isZh ? '分发' : 'Distribute',
            body: isZh ? '打开 RSS、Atom 或 JSON Feed，核对更新标题、摘要和原文地址。' : 'Check the title, summary and article link in RSS, Atom or JSON Feed.',
          },
        ],
      }}
      blocks={[
        {
          kind: 'grid',
          heading: isZh ? '按团队的方式管理内容' : 'Choose how your team publishes',
          items: [
            {
              title: isZh ? '可视化编辑' : 'Visual editing',
              body: isZh ? '在 Payload 后台组合首屏、正文与按钮，保存草稿，查看历史版本。' : 'Arrange headlines, rich text and buttons in Payload. Save drafts and review earlier versions.',
            },
            {
              title: isZh ? '版本管理' : 'Versioned articles',
              body: isZh ? '正文保存在 PostgreSQL 中。可以先写草稿、预览排版，核对版本后再发布。' : 'Keep posts in PostgreSQL. Draft the copy, review the layout and compare versions before publishing.',
            },
            {
              title: isZh ? '品牌与语言' : 'Brand and language',
              body: isZh ? '用一份配置切换标志、字体和强调色。界面提供七种语言与明暗主题。' : 'Change logos, type and colors through a single preset. Offer seven interface languages and light or dark themes.',
            },
            {
              title: isZh ? '读者订阅' : 'Reader subscriptions',
              body: isZh ? '为读者提供三种订阅源，在后台管理邮箱订阅和 Webhook 地址。' : 'Offer three feed formats and manage email subscriptions and webhook destinations in the CMS.',
            },
          ],
        },
        {
          kind: 'code',
          heading: isZh ? '部署自己的站点' : 'Run a copy',
          intro: isZh
            ? 'Docker Compose 会拉起 PostgreSQL 16 和站点，并把数据库与媒体放进卷里。只改前端时，用 pnpm dev 即可；构建时无需连接数据库。'
            : 'Docker Compose starts PostgreSQL 16 and the site, and keeps the database and media in volumes. For frontend work, pnpm dev is enough. The production build does not need a live database.',
          samples: [
            { caption: isZh ? '自托管：' : 'Self-host:', code: COMPOSE },
            { caption: isZh ? '本地开发：' : 'Local development:', code: DEV },
          ],
        },
        {
          kind: 'links',
          heading: isZh ? '查看本站的订阅源' : 'Explore the feeds',
          items: [
            { href: '/rss.xml', label: 'RSS', external: true },
            { href: '/atom.xml', label: 'Atom', external: true },
            { href: '/feed.json', label: 'JSON Feed', external: true },
          ],
        },
      ]}
      changelog={{
        heading: t.changelog,
        intro: isZh
          ? 'DeltaPrism 的版本更新与发布说明。'
          : 'Release notes and version history for DeltaPrism.',
        entries: changelogEntries,
        sourceUrl: PRISM_CHANGELOG_RAW,
        linkBase: PRISM_LINK_BASE,
        repositoryUrl: `${SITE_CONFIG.githubRepo}/blob/main/CHANGELOG.md`,
        viewAllLabel: t.allVersions,
      }}
    />
  )
}
