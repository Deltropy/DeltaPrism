export type ToolGroup = 'all' | 'posts' | 'content' | 'org' | 'system'

type ToolItem = {
  name: string
  group: Exclude<ToolGroup, 'all'>
  kind: 'read' | 'write' | 'delete'
  zhLabel: string
  enLabel: string
  zhDesc: string
  enDesc: string
}

export const MCP_TOOLS: ToolItem[] = [
  // Posts
  { name: 'posts_list', group: 'posts', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '按状态、分类、标签或关键词查询文章列表', enDesc: 'List posts filtered by status, category, tag, or query' },
  { name: 'posts_get', group: 'posts', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '按 ID 或 slug 读取单篇文章完整内容', enDesc: 'Read full localized content of a post by ID or slug' },
  { name: 'posts_create', group: 'posts', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '新建草稿或直接发布文章', enDesc: 'Create a draft or publish a new post' },
  { name: 'posts_update', group: 'posts', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '修改正文、译文、元数据或发布状态', enDesc: 'Update body, translations, metadata, or status' },
  { name: 'posts_delete', group: 'posts', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '永久删除文章', enDesc: 'Permanently delete a post' },
  { name: 'posts_bulk_update', group: 'posts', kind: 'write', zhLabel: '批量', enLabel: 'Bulk', zhDesc: '批量修改文章作者、分类、标签、置顶与发布状态', enDesc: 'Bulk update post authors, category, tags, featured, or status' },
  { name: 'posts_bulk_delete', group: 'posts', kind: 'delete', zhLabel: '批量删', enLabel: 'Bulk Del', zhDesc: '按 ID 或 slug 批量删除多篇文章', enDesc: 'Bulk delete posts by IDs or slugs' },
  // Pages & Announcements
  { name: 'pages_list', group: 'content', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '查询所有页面与草稿', enDesc: 'List CMS pages and drafts' },
  { name: 'pages_get', group: 'content', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '读取单页详情与区块结构', enDesc: 'Read a page and its layout blocks' },
  { name: 'pages_create', group: 'content', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '新建自定义页面 (/p/slug)', enDesc: 'Create a custom page (/p/slug)' },
  { name: 'pages_update', group: 'content', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '更新页面标题、摘要或发布状态', enDesc: 'Update page title, description, or status' },
  { name: 'pages_delete', group: 'content', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '删除自定义页面（保护预设页）', enDesc: 'Delete a custom page (preset pages protected)' },
  { name: 'announcements_list', group: 'content', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '列出首页通知条', enDesc: 'List homepage announcements' },
  { name: 'announcements_create', group: 'content', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '新建或定时发布首页通知', enDesc: 'Create or schedule a homepage announcement' },
  { name: 'announcements_update', group: 'content', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '修改通知文案、链接或开关', enDesc: 'Update announcement copy, link, or active flag' },
  { name: 'announcements_delete', group: 'content', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '删除首页通知', enDesc: 'Delete an announcement' },
  { name: 'studies_list', group: 'content', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '列出实验报告', enDesc: 'List experiment studies' },
  { name: 'studies_get', group: 'content', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '读取单份实验报告详情', enDesc: 'Read a study by ID or slug' },
  { name: 'studies_create', group: 'content', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '新建实验报告与可视化指标', enDesc: 'Create a study with animated metrics' },
  { name: 'studies_update', group: 'content', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '更新实验报告内容或状态', enDesc: 'Update a study by ID or slug' },
  { name: 'studies_delete', group: 'content', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '删除实验报告', enDesc: 'Delete a study' },
  { name: 'moments_list', group: 'content', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '列出动态瞬间列表', enDesc: 'List short-form moments' },
  { name: 'moments_create', group: 'content', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '发布或草稿一条动态瞬间', enDesc: 'Create a short-form moment' },
  { name: 'moments_update', group: 'content', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '更新动态瞬间正文、标签或置顶状态', enDesc: 'Update a moment by ID' },
  { name: 'moments_delete', group: 'content', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '永久删除动态瞬间', enDesc: 'Delete a moment by ID' },
  // Organization & Audience
  { name: 'members_list', group: 'org', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '查询组织成员资料', enDesc: 'List member profiles' },
  { name: 'members_update', group: 'org', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '编辑成员职务、简介与公开状态', enDesc: 'Update member role, bio, or directory visibility' },
  { name: 'users_list', group: 'org', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '查看后台账号与待审批列表', enDesc: 'List user accounts and pending sign-ups' },
  { name: 'users_approve', group: 'org', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '审批通过或拒绝新成员注册', enDesc: 'Approve or reject pending member sign-ups' },
  { name: 'subscribers_list', group: 'org', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '查询邮件订阅者列表', enDesc: 'List email subscribers' },
  { name: 'subscribers_delete', group: 'org', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '移除指定订阅邮箱', enDesc: 'Remove a subscriber by ID or email' },
  { name: 'links_list', group: 'org', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '查看友情链接列表', enDesc: 'List partner and friend links' },
  { name: 'links_create', group: 'org', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '新建友情链接', enDesc: 'Create a partner or friend link' },
  { name: 'links_delete', group: 'org', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '删除友情链接', enDesc: 'Delete a link by ID' },
  // Media, Settings & Integrations
  { name: 'site_stats', group: 'system', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '获取站点各模块实时统计数据', enDesc: 'Get live counts across all CMS collections' },
  { name: 'media_list', group: 'system', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '检索媒体库文件与附件', enDesc: 'List uploaded media assets' },
  { name: 'media_delete', group: 'system', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '删除指定媒体文件', enDesc: 'Delete a media asset by ID' },
  { name:'products_get',group:'content',kind:'read',zhLabel:'只读',enLabel:'Read',zhDesc:'读取产品落地页与版本',enDesc:'Read product pages and revisions' },
  { name:'landing_release',group:'content',kind:'write',zhLabel:'写入',enLabel:'Write',zhDesc:'发布、定时、取消或回滚落地页',enDesc:'Schedule, cancel, publish or roll back' },
  { name:'landing_preview',group:'content',kind:'read',zhLabel:'读取',enLabel:'Read',zhDesc:'获取管理员预览链接',enDesc:'Get preview path' },
  { name:'landing_upload',group:'content',kind:'write',zhLabel:'写入',enLabel:'Write',zhDesc:'上传独立落地页草稿',enDesc:'Upload landing draft' },
  { name:'landing_versions',group:'content',kind:'read',zhLabel:'读取',enLabel:'Read',zhDesc:'列出落地页版本',enDesc:'List landing versions' },
  { name:'products_apply',group:'content',kind:'write',zhLabel:'写入',enLabel:'Write',zhDesc:'预检或应用单个产品的增删改与定时发布',enDesc:'Preview or apply product edits and scheduled releases' },
  { name: 'site_settings_get', group: 'system', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '读取站点设置', enDesc: 'Read site settings' },
  { name: 'site_settings_update', group: 'system', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '按字段更新站点设置', enDesc: 'Patch site settings fields' },
  { name: 'mail_settings_get', group: 'system', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '读取 SMTP 邮件配置（不含密钥）', enDesc: 'Read SMTP settings (excludes secret)' },
  { name: 'mail_settings_update', group: 'system', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '更新 SMTP 配置与发信开关', enDesc: 'Update SMTP config and delivery toggle' },
  { name: 'webhooks_list', group: 'system', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '列出已配置的 Webhook 通道', enDesc: 'List configured notification webhooks' },
  { name: 'webhooks_create', group: 'system', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '新建发布事件 Webhook', enDesc: 'Create a publishing webhook' },
  { name: 'webhooks_update', group: 'system', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '修改 Webhook 地址、事件或启用状态', enDesc: 'Update webhook URL, events, or active flag' },
  { name: 'webhooks_delete', group: 'system', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '删除 Webhook', enDesc: 'Delete a webhook' },
  { name: 'redirects_list', group: 'system', kind: 'read', zhLabel: '只读', enLabel: 'Read', zhDesc: '查看站内重定向规则', enDesc: 'List URL redirect rules' },
  { name: 'redirects_create', group: 'system', kind: 'write', zhLabel: '写入', enLabel: 'Write', zhDesc: '新建 301/308 重定向规则', enDesc: 'Create a 301/308 redirect rule' },
  { name: 'redirects_delete', group: 'system', kind: 'delete', zhLabel: '删除', enLabel: 'Delete', zhDesc: '删除重定向规则', enDesc: 'Delete a redirect rule' },
  { name: 'collection_bulk_action', group: 'system', kind: 'write', zhLabel: '批量', enLabel: 'Bulk', zhDesc: '跨集合批量更新或删除（页面/通知/成员/账号审批/订阅/媒体/Webhook/重定向）', enDesc: 'Run bulk update or delete across any CMS collection' },
]
