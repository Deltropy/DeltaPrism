import { brand } from './brand'
import { SITE_CONFIG } from './site'
import { heroText } from './hero'
import { MESSAGES } from '../lib/i18n'
import { DELTROPY_SEARCH_DESCRIPTION } from '../lib/site-metadata'
import type { SiteSetting } from '../payload-types'

export function deltropySettings(current: Partial<SiteSetting>) {
  const name = current.organization || SITE_CONFIG.organization
  return {
    homeStyle: 'tiles',
    title: name, titleZh: current.title || name, titleZhTw: current.titleZh || current.title || name,
    titleJa: current.title || name, titleDe: current.title || name, titleFr: current.title || name, titleEs: current.title || name,
    organization: name, description: DELTROPY_SEARCH_DESCRIPTION,
    logo: brand.logo, darkLogo: current.logo || brand.darkLogo,
    icon: current.darkIcon || brand.icon, darkIcon: current.icon || brand.darkIcon,
    lightAccent: brand.light.accent, darkAccent: brand.dark.accent,
    email: SITE_CONFIG.email, repository: SITE_CONFIG.githubOrg,
    headline: name, headlineZh: current.headline || name,
    tagline: heroText.en[0], taglineZh: heroText['zh-CN'][0],
    mission: heroText.en[1], missionZh: heroText['zh-CN'][1],
    scrollLabel: heroText.en[2], scrollLabelZh: heroText['zh-CN'][2],
    briefing: heroText.en[3], briefingZh: heroText['zh-CN'][3],
    newsTitle: 'Blog & Newsroom', newsTitleZh: '博客与动态',
    catalog: 'Products by ' + name, catalogZh: name + ' 开源产品矩阵',
    catalogIntro: 'From research data collection with Argus and version-aware retrieval with DeltaRAG Studio and DeltaRAG-CLI, to the agent-oriented SaaS foundation DeltaSeed, to the open-source web platform DeltaPrism.',
    catalogIntroZh: '从研究采集引擎 Argus、跨版本检索引擎 DeltaRAG Studio 和命令行工具 DeltaRAG-CLI，到面向 Agent 的 SaaS 底座 DeltaSeed，再到驱动本官网的 DeltaPrism。',
    studioCard: 'Find the source of a citation after a revision', studioCardZh: '文档修订后，引用的原文在哪里？',
    studioSummary: 'Compare editions, check which terms applied on a given date and open the cited passage on the original page.',
    studioSummaryZh: '对照不同版本，回到当时生效的条款，在原始页面上核对每一处引用。',
    studioIntro: MESSAGES.en.tag, studioIntroZh: MESSAGES['zh-CN'].tag,
    studioAction: MESSAGES.en.try, studioActionZh: MESSAGES['zh-CN'].try, studioUrl: 'https://studio.deltropy.com',
    cliCard: 'Sync, search and compare from the terminal', cliCardZh: '在终端同步、检索与对比文档',
    cliIntro: 'Bring a folder into your terminal workflow. Sync your files, search a passage and trace it back through its history.',
    cliIntroZh: '把文档目录接入终端。同步一次，搜索一句话，再沿着版本记录找到改动。',
    cliAction: 'Get started', cliActionZh: '安装与使用', cliUrl: '#start',
    prismCard: 'Open-source website & CMS', prismCardZh: '开源全栈官网与 CMS 平台',
    prismIntro: 'Give your site, product pages and newsroom one home. Compose a page in the editor and share updates with your readers.',
    prismIntroZh: '让官网、产品页和动态共用一套发布流程。用可视化后台编辑页面，再把更新交到读者手中。',
    prismAction: 'View the repository', prismActionZh: '查看仓库', prismUrl: SITE_CONFIG.githubRepo,
    seedCard: 'Agent-oriented full-stack low-code framework for SaaS', seedCardZh: '面向 Agent 的全栈低代码 SaaS 底座框架',
    seedIntro: 'A full-stack low-code framework for coding agents and teams. Scaffold a SaaS module in one command with accounts, permissions and tenant isolation built in.',
    seedIntroZh: '面向编程 Agent 和开发团队的全栈低代码框架。用一条命令生成业务模块，复用账号、权限和租户隔离，搭建多租户 SaaS。',
    seedAction: 'View source', seedActionZh: '查看源码', seedUrl: SITE_CONFIG.seedRepo,
    subscribeTitle: 'Get new posts by email', subscribeTitleZh: '订阅最新文章',
    subscribeIntro: 'Subscribe by email, or plug our RSS, Atom, and JSON Feeds directly into your reader or webhooks.',
    subscribeIntroZh: '支持邮件订阅，或直接使用 RSS / Atom / JSON Feed 接入任意阅读器与 Webhook。',
    subscribeAction: 'Subscribe', subscribeActionZh: '订阅更新',
    footer: 'Open research and self-hostable infrastructure for evolving knowledge.',
    footerZh: '面向演进式知识的开放研究与开源工程基础设施。',
    copyright: '© 2026 ' + name, powered: 'Powered by ' + SITE_CONFIG.platform,
  } satisfies Partial<SiteSetting>
}

export function missingSettings(current: Partial<SiteSetting>) {
  const defaults = deltropySettings(current)
  return Object.fromEntries(Object.entries(defaults).filter(([key]) => !current[key as keyof SiteSetting]))
}
