import { appearanceSchema } from '../lib/appearance'
import { normalizeConsoleLinks } from '../lib/admin-links'
import { preserveProductRelease, releasedProducts } from '../lib/product-publishing'
import { productFieldsList } from './product-fields'
import { defaultProducts } from '../lib/products'
import { missingSettings } from '../config/deltropy-settings'
import { demo, siteUrl, validPublicUrl } from '../lib/preset'
import { DELTROPY_SEARCH_DESCRIPTION } from '../lib/site-metadata'
import { isStaffUser, staff } from '../lib/access'
import type { Field, GlobalConfig } from 'payload'
import { ENABLED_NAV_GROUPS, SITE_CONFIG } from '../config/site'

type Bi = { zh: string; en: string }
const text = (name: string, label: Bi, defaultValue?: string): Field =>
  ({ name, label, type: 'text', defaultValue, maxLength: 300 })
const pair = (name: string, label: Bi): Field => ({
  type: 'row',
  fields: [
    text(name, { zh: `${label.zh}（EN）`, en: `${label.en} (EN)` }),
    text(name + 'Zh', { zh: `${label.zh}（中文）`, en: `${label.en} (ZH)` }),
  ],
})
const toggle = (name: string, label: Bi): Field => ({ name, label, type: 'checkbox', defaultValue: true })
const link = (name: string, label: Bi, defaultValue?: string): Field => ({
  name, label, type: 'text', defaultValue,
  validate: (value: string | null | undefined) => !value || (name === 'cliUrl' && /^#[\w-]+$/.test(value)) || /^(https:\/\/[^/]|\/(?!\/))[^\s\\]*$/.test(value) || '请输入站内路径或 HTTPS 地址',
})
const productFields = (name: string, label: string): Field => ({
  type: 'collapsible', label, admin: { initCollapsed: true }, fields: [
    pair(name + 'Card', { zh: '首页卡片标题', en: 'Home Card Title' }),
    pair(name + 'Intro', { zh: '产品简介', en: 'Summary' }),
    pair(name + 'Action', { zh: '主按钮文字', en: 'Primary CTA' }),
    link(name + 'Url', { zh: '主按钮链接', en: 'Primary URL' }),
  ],
})

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: { zh: '站点设置', en: 'Site Settings' },
  admin: {
    group: { zh: '设置', en: 'Settings' },
    description: {
      zh: '保存后刷新前台生效。留空项沿用默认文案，请勿在此填写密钥。',
      en: 'Refresh the site after saving. Blank fields fall back to defaults. Never store secrets here.',
    },
  },
  hooks: { beforeChange:[preserveProductRelease], beforeOperation:[({operation,args})=>{
    // Payload normalizes missing arrays to [] during field validation.
    if(operation !== 'update' || !args?.data) return
    normalizeConsoleLinks(args.data.links)
    if (args.data.products !== undefined) args.data.catalogReady = true
    else delete args.data.catalogReady
  }], afterRead: [({ doc, context, overrideAccess, req }) => {
    if (demo && !doc.catalogReady && !doc.products?.length && !context.rawSettings) doc.products = defaultProducts()
    if (demo && !context.rawSettings) {
      if (doc.studioUrl === 'https://app.deltarag.org') doc.studioUrl = 'https://studio.deltropy.com'
      Object.assign(doc, missingSettings(doc))
    }
    if (!overrideAccess && !isStaffUser(req?.user) && doc.products) doc.products = releasedProducts(doc.products)
    normalizeConsoleLinks(doc.links)
    for (const item of doc.links ?? []) {
      if (item.href === '/experiments' && /^(实验|研究)中心\s*[（(]00[–—-]10[）)]$/.test(item.zh)) item.zh = '研究中心'
    }
    return doc
  }] },
  access: { read: () => true, update: staff },
  fields: [{ type: 'tabs', tabs: [
    {
      label: { zh: '品牌与搜索', en: 'Brand & SEO' },
      fields: [
        text('organization', { zh: '组织名称', en: 'Organization Name' }, demo ? SITE_CONFIG.organization : 'My Site'),
        {
          type: 'text',
          name: 'publicUrl',
          label: { zh: '站点公网地址', en: 'Public Site URL' },
          admin: {
            placeholder: siteUrl(),
            description: {
              zh: '例如 https://example.com，用于邮件链接与 RSS / Atom / JSON Feed。留空使用环境变量。',
              en: 'e.g. https://example.com. Used in emails and RSS / Atom / JSON feeds. Leave blank to use env defaults.',
            },
          },
          access: { update: ({ req }) => req.user?.role === 'admin' || req.user?.id === 1 },
          validate: (value: string | null | undefined) => !value?.trim() || validPublicUrl(value.trim()) || '请输入完整的 HTTP 或 HTTPS 站点根地址',
        },
        text('title', { zh: '站点标题（EN）', en: 'Site Title (EN)' }),
        text('titleZh', { zh: '站点标题（简体中文）', en: 'Site Title (zh-CN)' }),
        text('titleZhTw', { zh: '站点标题（繁體中文）', en: 'Site Title (zh-TW)' }),
        text('titleJa', { zh: '站点标题（日本語）', en: 'Site Title (ja)' }),
        text('titleDe', { zh: '站点标题（Deutsch）', en: 'Site Title (de)' }),
        text('titleFr', { zh: '站点标题（Français）', en: 'Site Title (fr)' }),
        text('titleEs', { zh: '站点标题（Español）', en: 'Site Title (es)' }),
        text('description', { zh: '搜索摘要', en: 'Meta Description' }, demo ? DELTROPY_SEARCH_DESCRIPTION : undefined),
        link('logo', { zh: '浅色 Logo', en: 'Light Logo' }),
        link('darkLogo', { zh: '深色 Logo', en: 'Dark Logo' }),
        link('icon', { zh: '浅色网站图标', en: 'Light Favicon' }),
        link('darkIcon', { zh: '深色网站图标', en: 'Dark Favicon' }),
        ...(['light', 'dark'] as const).map((mode): Field => ({
          name: mode + 'Accent',
          label: mode === 'light'
            ? { zh: '浅色主题强调色', en: 'Light Accent Color' }
            : { zh: '深色主题强调色', en: 'Dark Accent Color' },
          type: 'text',
          validate: (v: string | null | undefined) => !v || /^#[0-9a-f]{6}$/i.test(v) || '请使用 #RRGGBB 格式',
        })),
      ],
    },
    {
      label: { zh: '首页', en: 'Home' },
      fields: [
        {name:'appearance',type:'json',admin:{hidden:true},
          validate:value=>value==null || appearanceSchema.safeParse(value).success || 'Invalid site appearance'},
        {name:'homeStyle',type:'select',label:{zh:'首页风格',en:'Homepage style'},defaultValue:demo ? 'tiles' : 'classic',required:true,
          options:[
            {value:'classic',label:demo ? {zh:'海底白门',en:'Ocean doorway'} : {zh:'经典首页',en:'Classic'}},
            {value:'tiles',label:{zh:'简约平铺',en:'Minimal tiles'}},
          ]},
        pair('headline', { zh: '主标题', en: 'Headline' }),
        pair('tagline', { zh: '副标题', en: 'Tagline' }),
        pair('mission', { zh: '一句话定位', en: 'Mission' }),
        link('heroImage', { zh: '首屏背景图', en: 'Hero Background Image' }),
        toggle('wildlife', { zh: '海洋生物动效', en: 'Marine Wildlife Animation' }),
        toggle('lightEffects', { zh: '水下光效', en: 'Underwater Lighting' }),
        pair('briefing', { zh: '资讯区标题', en: 'News Section Title' }),
        pair('scrollLabel', { zh: '下滑提示', en: 'Scroll Prompt' }),
        { name: 'postCount', label: { zh: '首页展示文章数', en: 'Homepage Post Count' }, type: 'number', min: 1, max: 12, defaultValue: 4 },
        toggle('showNews', { zh: '显示资讯区', en: 'Show News Section' }),
        toggle('showProducts', { zh: '显示产品区', en: 'Show Products Section' }),
        toggle('showResearch', { zh: '显示研究区', en: 'Show Research Section' }),
        toggle('showSubscribe', { zh: '显示订阅区', en: 'Show Subscribe Section' }),
      ],
    },
    {
      label: { zh: '导航', en: 'Navigation' },
      fields: [
        {
          name: 'hideAdminEntry',
          type: 'checkbox',
          label: { zh: '隐藏前台后台入口', en: 'Hide Admin Link on Public Pages' },
          defaultValue: false,
          admin: {
            description: {
              zh: '开启后隐藏公开页上的后台按钮，仍可直接访问 /console 登录。',
              en: 'Hides admin shortcuts on public pages. /console remains directly accessible.',
            },
          },
        },
        ...ENABLED_NAV_GROUPS.map(g => toggle('nav_' + g.id, { zh: '显示' + g.label['zh-CN'], en: 'Show ' + g.label.en })),
        {
          type: 'checkbox',
          name: 'newsroom',
          label: { zh: '显示新闻', en: 'Show News' },
          defaultValue: true,
        },
        {
          type: 'array',
          name: 'links',
          label: { zh: '导航菜单项', en: 'Menu Items' },
          admin: {
            initCollapsed: true,
            description: {
              zh: '支持拖拽排序或增删；清空后恢复默认菜单。',
              en: 'Drag to reorder, edit, or remove items. Clear the list to restore defaults.',
            },
          },
          defaultValue: !demo ? [] : ENABLED_NAV_GROUPS.flatMap(g => g.items.map(i => ({ menu: g.id, en: i.label.en, zh: i.label.zh, href: i.href }))),
          fields: [
            {
              type: 'select',
              name: 'menu',
              label: { zh: '所属分组', en: 'Menu Group' },
              required: true,
              options: ENABLED_NAV_GROUPS.map(g => ({ label: { zh: g.label['zh-CN'], en: g.label.en }, value: g.id })),
            },
            { type: 'text', name: 'en', required: true, label: { zh: '英文名称', en: 'English Label' } },
            text('zh', { zh: '中文名称', en: 'Chinese Label' }),
            link('href', { zh: '链接地址', en: 'URL' }),
            { type: 'checkbox', name: 'hidden', label: { zh: '隐藏', en: 'Hidden' } },
          ],
        },
      ],
    },
    {
      label: { zh: '产品', en: 'Products' },
      fields: [
        ...productFieldsList,
        {type:'collapsible',label:{zh:'原有页面文案',en:'Original page copy'},admin:{initCollapsed:true,...(demo ? {} : {condition:()=>false})},fields:[
        productFields('studio', 'DeltaRAG Studio'),
        productFields('cli', 'DeltaRAG-CLI'),
        productFields('seed', 'DeltaSeed'),
        productFields('prism', 'DeltaPrism'),
        ]},
      ],
    },
    {
      label: { zh: '页面文案与订阅', en: 'Copy & Subscribe' },
      fields: [
        pair('newsTitle', { zh: '新闻页标题', en: 'News Page Title' }),
        pair('catalog', { zh: '产品总览标题', en: 'Products Title' }),
        pair('catalogIntro', { zh: '产品总览副标题', en: 'Products Intro' }),
        pair('studioSummary', { zh: '首页产品摘要', en: 'Home Product Summary' }),
        pair('subscribeTitle', { zh: '订阅标题', en: 'Subscribe Title' }),
        pair('subscribeIntro', { zh: '订阅说明', en: 'Subscribe Copy' }),
        pair('subscribeAction', { zh: '订阅按钮文字', en: 'Subscribe Button' }),
        toggle('showPrinciples', { zh: '显示组织原则', en: 'Show Organization Principles' }),
        {
          type: 'array',
          name: 'sections',
          label: { zh: '自定义区块', en: 'Custom Sections' },
          admin: {
            description: {
              zh: '附加在指定产品页或指南页底部，可拖拽排序。',
              en: 'Appended to the bottom of the selected product or guide page. Drag to reorder.',
            },
          },
          fields: [
            {
              type: 'select',
              name: 'target',
              label: { zh: '目标页面', en: 'Target Page' },
              required: true,
              options: ['studio', 'cli', 'argus', 'seed', 'prism', 'organization', 'developers/studio', 'developers/cli', 'developers/argus', 'developers/seed', 'developers/prism', 'developers/feeds'],
            },
            pair('heading', { zh: '标题', en: 'Heading' }),
            { type: 'textarea', name: 'body', label: { zh: '正文（EN）', en: 'Body (EN)' } },
            { type: 'textarea', name: 'bodyZh', label: { zh: '正文（中文）', en: 'Body (ZH)' } },
            link('href', { zh: '按钮链接', en: 'Link URL' }),
            pair('action', { zh: '按钮文字', en: 'Link Label' }),
          ],
        },
      ],
    },
    {
      label: { zh: '成员注册', en: 'Registration' },
      fields: [
        {
          name: 'allowMemberRegistration',
          type: 'checkbox',
          label: { zh: '开放成员自助注册', en: 'Allow Member Sign-up' },
          defaultValue: false,
          admin: {
            description: {
              zh: '开启后，后台登录页（/console/login）显示成员注册入口并自动生成成员资料；关闭时仅管理员可添加。',
              en: 'Shows a member sign-up tab on /console/login and creates a linked profile automatically. When off, only admins can add members.',
            },
          },
        },
        {
          name: 'requireRegistrationInvite',
          type: 'checkbox',
          label: { zh: '注册需填写邀请码', en: 'Require Invite Code' },
          defaultValue: false,
          admin: {
            description: {
              zh: '开启后，提交注册时必须输入下方配置的邀请码。',
              en: 'Applicants must enter a valid invite code listed below.',
            },
          },
        },
        {
          name: 'registrationInviteCode',
          type: 'textarea',
          label: { zh: '邀请码', en: 'Invite Codes' },
          maxLength: 500,
          access: { read: ({ req }) => isStaffUser(req.user), update: ({ req }) => isStaffUser(req.user) },
          admin: {
            description: {
              zh: '支持多个邀请码，用逗号或换行分隔；留空时无法注册。',
              en: 'Separate multiple codes with commas or new lines. Leave blank to block sign-ups when required.',
            },
          },
        },
        {
          name: 'requireRegistrationApproval',
          type: 'checkbox',
          label: { zh: '新注册需管理员审批', en: 'Require Admin Approval' },
          defaultValue: false,
          admin: {
            description: {
              zh: '开启后新账号默认「待审批」，在「账号」中改为「已通过」后才能登录。',
              en: 'New accounts start as Pending until an admin changes their status to Approved under Users.',
            },
          },
        },
      ],
    },
    {
      label: { zh: '评论', en: 'Comments' },
      fields: [
        {
          name: 'commentsProvider',
          type: 'select',
          label: { zh: '评论系统', en: 'Comments Provider' },
          defaultValue: 'none',
          options: [
            { label: { zh: '关闭', en: 'Disabled' }, value: 'none' },
            { label: 'Giscus (GitHub Discussions)', value: 'giscus' },
            { label: 'Waline', value: 'waline' },
            { label: 'Twikoo', value: 'twikoo' },
          ],
          admin: {
            description: {
              zh: '按需接入外部评论组件，关闭时零加载开销。',
              en: 'Optionally embed an external comments widget on articles. Zero overhead when disabled.',
            },
          },
        },
        {
          name: 'giscusRepo',
          type: 'text',
          label: { zh: 'Giscus 仓库 (owner/repo)', en: 'Giscus Repo (owner/repo)' },
          admin: { condition: (data) => data?.commentsProvider === 'giscus', placeholder: 'Deltropy/DeltaPrism' },
        },
        {
          name: 'giscusRepoId',
          type: 'text',
          label: { zh: 'Giscus Repo ID', en: 'Giscus Repo ID' },
          admin: { condition: (data) => data?.commentsProvider === 'giscus' },
        },
        {
          name: 'giscusCategory',
          type: 'text',
          label: { zh: 'Giscus 分类名', en: 'Giscus Category' },
          admin: { condition: (data) => data?.commentsProvider === 'giscus', placeholder: 'Announcements' },
        },
        {
          name: 'giscusCategoryId',
          type: 'text',
          label: { zh: 'Giscus Category ID', en: 'Giscus Category ID' },
          admin: { condition: (data) => data?.commentsProvider === 'giscus' },
        },
        {
          name: 'walineServerUrl',
          type: 'text',
          label: { zh: 'Waline 服务端地址', en: 'Waline Server URL' },
          admin: { condition: (data) => data?.commentsProvider === 'waline', placeholder: 'https://comments.example.com' },
          validate: (v: string | null | undefined) => !v || /^https:\/\/[^\s]+$/.test(v.trim()) || '请输入 HTTPS 地址',
        },
        {
          name: 'twikooEnvId',
          type: 'text',
          label: { zh: 'Twikoo 环境 ID / 地址', en: 'Twikoo Env ID / URL' },
          admin: { condition: (data) => data?.commentsProvider === 'twikoo' },
        },
      ],
    },
    {
      label: { zh: 'SEO 与统计', en: 'SEO & Analytics' },
      fields: [
        {
          name: 'enableViewCounts',
          type: 'checkbox',
          label: { zh: '开启无 Cookie 阅读统计', en: 'Enable Cookie-Free View Counts' },
          defaultValue: false,
          admin: {
            description: {
              zh: '统计文章与实验报告的阅读次数（不写 Cookie、不引入第三方脚本），并在后台展示热门排行。',
              en: 'Count views for posts and studies without cookies or third-party trackers, and display top content in the dashboard.',
            },
          },
        },
        {
          name: 'googleVerification',
          type: 'text',
          label: { zh: 'Google 站长验证 (google-site-verification)', en: 'Google Site Verification' },
          maxLength: 160,
          admin: { placeholder: 'google-site-verification token' },
        },
        {
          name: 'bingVerification',
          type: 'text',
          label: { zh: 'Bing 站长验证 (msvalidate.01)', en: 'Bing Site Verification (msvalidate.01)' },
          maxLength: 160,
        },
        {
          name: 'analyticsProvider',
          type: 'select',
          label: { zh: '隐私统计脚本', en: 'Privacy Analytics' },
          defaultValue: 'none',
          options: [
            { label: { zh: '关闭', en: 'Disabled' }, value: 'none' },
            { label: 'Umami', value: 'umami' },
            { label: 'Plausible', value: 'plausible' },
          ],
        },
        {
          name: 'analyticsScriptUrl',
          type: 'text',
          label: { zh: '统计脚本地址 (HTTPS)', en: 'Analytics Script URL (HTTPS)' },
          admin: {
            condition: (data) => data?.analyticsProvider && data.analyticsProvider !== 'none',
            placeholder: 'https://analytics.example.com/script.js',
          },
          validate: (v: string | null | undefined) => !v || /^https:\/\/[^\s]+$/.test(v.trim()) || '请输入 HTTPS 地址',
        },
        {
          name: 'analyticsWebsiteId',
          type: 'text',
          label: { zh: '站点 ID / Domain', en: 'Website ID / Domain' },
          maxLength: 160,
          admin: {
            condition: (data) => data?.analyticsProvider && data.analyticsProvider !== 'none',
            description: {
              zh: 'Umami 填写 Website ID，Plausible 填写域名（如 deltropy.com）。',
              en: 'Website ID for Umami, or data-domain for Plausible (e.g. deltropy.com).',
            },
          },
        },
      ],
    },
    {
      label: { zh: '页脚与联系', en: 'Footer & Contact' },
      fields: [
        { type: 'email', name: 'email', label: { zh: '联系邮箱', en: 'Contact Email' }, defaultValue: demo ? SITE_CONFIG.email : undefined },
        link('repository', { zh: 'GitHub 主页', en: 'GitHub URL' }, demo ? SITE_CONFIG.githubOrg : undefined),
        pair('footer', { zh: '页脚简介', en: 'Footer Tagline' }),
        text('copyright', { zh: '版权声明', en: 'Copyright' }),
        text('powered', { zh: '底部署名', en: 'Powered By' }),
        toggle('showFooterNav', { zh: '显示页脚导航', en: 'Show Footer Links' }),
      ],
    },
  ] }],
}
