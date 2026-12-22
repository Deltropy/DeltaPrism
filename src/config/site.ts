import { brand } from './brand'
import type { Locale } from '@/lib/i18n'

export * from './categories'

export interface NavChildItem {
  href: string
  external?: boolean
  label: { en: string; zh: string }
  description: { en: string; zh: string }
}

export interface NavGroupConfig {
  id: 'research' | 'products' | 'developers' | 'organization' | 'business' | 'newsroom'
  enabled: boolean
  label: Record<Locale, string>
  href?: string
  items: NavChildItem[]
}

export const SITE_CONFIG = {
  organization: brand.name,
  platform: 'DeltaPrism',
  email: 'ethan@deltarag.org',
  githubOrg: 'https://github.com/Deltropy',
  argusRepo: 'https://github.com/Deltropy/DeltaArgus',
  seedRepo: 'https://github.com/Deltropy/DeltaSeed',
  githubRepo: 'https://github.com/Deltropy/DeltaPrism',
  deltaragRepo: 'https://github.com/Deltropy/DeltaRAG-Studio',
  studioAppUrl: 'https://studio.deltropy.com',
} as const

export const NAV_GROUPS: NavGroupConfig[] = [
  {
    id: 'research',
    enabled: true,
    label: {
      en: 'Research',
      'zh-CN': '研究',
      'zh-TW': '研究',
      ja: '研究',
      de: 'Forschung',
      fr: 'Recherche',
      es: 'Investigación',
    },
    items: [
      {
        href: '/experiments',
        label: { en: 'Experiment Hub', zh: '研究中心' },
        description: {
          en: 'All 11 reproducible studies from Stage 0 through Exp 10.',
          zh: '从 Stage 0 到 Exp 10 的全部 11 组可复现实验。',
        },
      },
      {
        href: '/experiments/exp9',
        label: { en: 'Citation Drift · Exp 09', zh: '引用位置漂移 · Exp 09' },
        description: {
          en: '96.44% citation drift across 2,551 pages of real revisions.',
          zh: '2,551 页真实文档修订中的 96.44% 引用漂移研究。',
        },
      },
      {
        href: '/experiments/exp10',
        label: { en: 'Historical Snapshots · Exp 10', zh: '历史快照检索 · Exp 10' },
        description: {
          en: 'Point-in-time retrieval with zero future or expired leaks.',
          zh: '按历史日期精准回溯，零未来与过期版本泄漏。',
        },
      },
      {
        href: '/news?category=research',
        label: { en: 'Research Blog', zh: '研究专栏' },
        description: {
          en: 'Deep dives into retrieval, incremental indexing, and evaluation.',
          zh: '深入解读检索架构、增量索引与评测方法论。',
        },
      },
    ],
  },
  {
    id: 'products',
    enabled: true,
    label: {
      en: 'Products',
      'zh-CN': '产品',
      'zh-TW': '產品',
      ja: '製品',
      de: 'Produkte',
      fr: 'Produits',
      es: 'Productos',
    },
    items: [
      {
        href: '/product/deltarag',
        label: { en: 'DeltaRAG Studio', zh: 'DeltaRAG Studio' },
        description: {
          en: 'Review documents and trace citations across revisions.',
          zh: '跨版本检索、精确引文与历史快照。',
        },
      },
      {
        href: '/products/cli',
        label: { en: 'DeltaRAG-CLI', zh: 'DeltaRAG-CLI' },
        description: {
          en: 'Sync files and search revisions from the terminal.',
          zh: '从终端同步文档、对比版本和检索历史内容。',
        },
      },
      {
        href: '/product/argus',
        label: { en: 'Argus', zh: 'Argus' },
        description: {
          en: 'Turn research goals into recurring collection tasks.',
          zh: '拆解长期调研目标，侦察信源并持续采集。',
        },
      },
      {
        href: '/product/deltaseed',
        label: { en: 'DeltaSeed', zh: 'DeltaSeed' },
        description: {
          en: 'Agent-oriented full-stack low-code framework for SaaS.',
          zh: '面向 Agent 的全栈 SaaS 低代码底座框架。',
        },
      },
      {
        href: '/product/deltaprism',
        label: { en: 'DeltaPrism', zh: 'DeltaPrism' },
        description: {
          en: 'Open-source full-stack website, blog & push platform.',
          zh: '开源全栈官网、博客与信息推送平台。',
        },
      },
      {
        href: '/products',
        label: { en: 'All Products', zh: '全部产品矩阵' },
        description: {
          en: 'Explore DeltaRAG Studio, DeltaRAG-CLI, Argus, DeltaSeed, and DeltaPrism.',
          zh: `浏览 ${brand.name} 全部开源产品与工具。`,
        },
      },
    ],
  },
  {
    id: 'developers',
    enabled: true,
    label: {
      en: 'Developers',
      'zh-CN': '开发者',
      'zh-TW': '開發者',
      ja: '開発者',
      de: 'Entwickler',
      fr: 'Développeurs',
      es: 'Desarrolladores',
    },
    items: [
      {
        href: '/developers/studio',
        label: { en: 'Run DeltaRAG Studio', zh: '本地运行 DeltaRAG Studio' },
        description: { en: 'Docker, volumes and health checks.', zh: '容器、数据卷与启动排查。' },
      },
      {
        href: '/developers/cli',
        label: { en: 'Index with DeltaRAG-CLI', zh: '用 DeltaRAG-CLI 建索引' },
        description: { en: 'Sync, search and inspect revisions.', zh: '同步、搜索与版本核对。' },
      },
      {
        href: '/developers/argus',
        label: { en: 'Research with Argus', zh: '用 Argus 开展调研' },
        description: { en: 'Plan a project and monitor sources.', zh: '拆解调研目标并持续观测。' },
      },
      {
        href: '/developers/seed',
        label: { en: 'Set up DeltaSeed', zh: '搭建 DeltaSeed 工作空间' },
        description: { en: 'Start a tenant and verify access.', zh: '本地部署与权限验证。' },
      },
      {
        href: '/developers/prism',
        label: { en: 'Deploy DeltaPrism', zh: '部署 DeltaPrism' },
        description: { en: 'Configure the site and publish.', zh: '数据库、站点配置与内容发布。' },
      },
      {
        href: '/developers/feeds',
        label: { en: 'Feed integration', zh: '订阅源接入' },
        description: { en: 'Read RSS, Atom and JSON Feed.', zh: '接入 RSS、Atom 和 JSON Feed。' },
      },
      {
        href: '/changelog',
        label: { en: 'Changelog', zh: '更新日志' },
        description: {
          en: 'Release history plus RSS, Atom, and JSON Feed endpoints.',
          zh: '实时版本日志及 RSS / Atom / JSON Feed 接口。',
        },
      },
    ],
  },
  {
    id: 'organization',
    enabled: true,
    label: {
      en: 'Organization',
      'zh-CN': '组织',
      'zh-TW': '組織',
      ja: '組織',
      de: 'Organisation',
      fr: 'Organisation',
      es: 'Organización',
    },
    items: [
      {
        href: '/organization',
        label: { en: `About ${brand.name}`, zh: `关于 ${brand.name}` },
        description: {
          en: 'Our mission, open-source projects, and engineering principles.',
          zh: `${brand.name} 的愿景、开源项目矩阵与工程原则。`,
        },
      },
      {
        href: '/organization/graph',
        label: { en: 'Knowledge Graph', zh: '知识图谱' },
        description: {
          en: 'Explore citation links and backlinks between articles and attachments.',
          zh: '以图谱方式浏览文章与附件之间的引用和反向链接关系。',
        },
      },
      {
        href: '/news',
        label: { en: 'Blog & Newsroom', zh: '博客与动态' },
        description: {
          en: 'Stories across Product, Organization, Science, and Research.',
          zh: '涵盖产品、组织、科学与研究领域的最新文章。',
        },
      },
      {
        href: '/news?category=organization',
        label: { en: 'Organization Updates', zh: '组织动态' },
        description: {
          en: 'Announcements, roadmap milestones, and community notes.',
          zh: '官方公告、路线图里程碑与社区进展。',
        },
      },
      {
        href: '/console',
        label: { en: 'CMS Console', zh: '内容管理后台' },
        description: {
          en: 'Modern editorial, product, and operations console powered by Payload CMS 3.',
          zh: '面向编辑与发布者的现代化内容管理、产品编排与运维工作台。',
        },
      },
    ],
  },
  {
    id: 'business',
    enabled: false, // Disabled for now; flip to true when Business section launches
    label: {
      en: 'Business',
      'zh-CN': '商业化',
      'zh-TW': '商業化',
      ja: 'ビジネス',
      de: 'Unternehmen',
      fr: 'Entreprise',
      es: 'Empresas',
    },
    items: [],
  },
]

export const ENABLED_NAV_GROUPS = NAV_GROUPS.filter((g) => g.enabled)

export function repositoryFor(path: string, configured?: string | null) {
  const { githubOrg, githubRepo, seedRepo, deltaragRepo } = SITE_CONFIG
  const routes: Record<string, string> = {
    '/product/deltarag': deltaragRepo, '/products/cli': deltaragRepo,
    '/developers/studio': deltaragRepo, '/developers/cli': deltaragRepo,
    '/product/argus': SITE_CONFIG.argusRepo, '/developers/argus': SITE_CONFIG.argusRepo,
    '/product/deltaseed': seedRepo, '/developers/seed': seedRepo,
    '/product/deltaprism': githubRepo, '/developers/prism': githubRepo, '/developers/feeds': githubRepo,
    '/changelog': deltaragRepo,
  }
  if (path.startsWith('/experiments')) return deltaragRepo
  const org = configured && !/github\.com\/(?:DeltaRAG-Studio|Deltropy)\/DeltaPrism\/?$/i.test(configured)
    ? configured : githubOrg
  return routes[path] || org
}
