<div align="center">

<img src="docs/assets/cover.png" alt="DeltaPrism 封面" width="100%" />

<h1>DeltaPrism</h1>

<p><strong>开源可自托管的官网、博客、开发者文档与研究发布平台。</strong></p>

<p>
  <a href="README.md">English</a> · <strong>简体中文</strong>
</p>

<p>
  <a href="https://github.com/Deltropy/DeltaPrism/releases"><img src="https://img.shields.io/badge/release-v0.2.2-0750ff?style=flat-square" alt="Release v0.2.1" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-10b981?style=flat-square" alt="MIT License" /></a>
  <a href="https://github.com/Deltropy/DeltaPrism/pkgs/container/deltaprism"><img src="https://img.shields.io/badge/docker-ghcr.io-2496ed?style=flat-square&logo=docker&logoColor=white" alt="Docker GHCR" /></a>
  <a href="https://modelcontextprotocol.io"><img src="https://img.shields.io/badge/MCP-55%20tools-6366f1?style=flat-square" alt="MCP 55 Tools" /></a>
</p>

<p>
  <img src="https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white" alt="Next.js 16" />
  <img src="https://img.shields.io/badge/React-19-087ea4?style=flat-square&logo=react&logoColor=white" alt="React 19" />
  <img src="https://img.shields.io/badge/Payload%20CMS-3-111827?style=flat-square&logo=payloadcms&logoColor=white" alt="Payload CMS 3" />
  <img src="https://img.shields.io/badge/PostgreSQL-16-336791?style=flat-square&logo=postgresql&logoColor=white" alt="PostgreSQL 16" />
  <img src="https://img.shields.io/badge/Tailwind%20CSS-4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS 4" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178c6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.8" />
</p>

</div>

---

## 简介

**DeltaPrism** 是基于 Next.js 16、Payload CMS 3 与 PostgreSQL 16 构建的可自托管官网与发布平台。它驱动着 [deltarag.org](https://deltarag.org) 与 [deltropy.com](https://deltropy.com)，默认以纯净的**空白站点预设**启动，方便个人或团队快速部署独立站点。

### v0.2.2 更新

**已有站点升级前请先备份 PostgreSQL 和媒体。** 从 v0.2.0 或 v0.2.1 升级需先停 Web 服务，按顺序执行[五份 SQL 脚本](deploy/README.md#v022-upgrade)，再启动新版镜像。保留原有 `PAYLOAD_SECRET`。从 v0.1.9 升级还需先执行[编辑功能迁移](deploy/v020-editorial-features.sql)。新站按下方流程初始化即可。

- **写作与发布**。文章和动态共用单栏所见即所得编辑器。写作时可查看双向链接，发布前设置作者、封面、别名和阅读时长。在 `/console/library` 一次处理最多 100 条记录，完整表单与版本历史已迁至 `/console/fields`。
- **简报与投递**。在 `/console/newsletter` 编排最多 30 篇文章，按订阅分组预览、分批发送、续发和处理退信。在「集成」里可筛选 Webhook 投递记录、查看响应并重放失败事件。
- **[媒体库](deploy/README.md#media-library-and-storage)**。批量移动文件，清理前扫描引用。新上传的受支持图片会生成 WebP 和 AVIF 版本。默认保留本地存储，也可配置 S3 或 Cloudflare R2。
- **[账户安全](deploy/README.md#account-security)**。管理员可在 `/console/security` 绑定验证器、生成一次性恢复码、管理有期限的只读或读写 PAT，并检索审计日志。现有 API Key 继续有效。
- **外观与布局**。在 `/console/settings` 预览字体和浅深色配色，切换页眉、页脚样式，分别调整平铺和经典首页的区块顺序。升级脚本也会修复旧菜单中的后台入口。

![DeltaPrism 单栏文章编辑器](public/promo/deltaprism/ui/editor.webp)

### 核心特性

- **统一阅读体验** — 常规文章（`/news/[slug]`）、开发者文档（`/developers/[slug]`）与交互式实验报告（`/experiments/[slug]`）统一采用左侧「作者 + 实时目录」边栏，支持自动阅读时长估算、KaTeX 数学公式、Mermaid 图表与代码块一键复制。
- **全量内容管理与组织** — 在 `/console` 统一管理文章、页面（普通页 / 开发者文档）、实验报告（`Studies`）、首页通知、成员、友情链接、媒体库、订阅者、Webhook 与 301/308 重定向规则；支持文章定时发布、`/news/archive` 时间线归档、`/news/tag/[tag]` 标签聚合以及按需接入 `Giscus` / `Waline` / `Twikoo` 评论区。
- **Obsidian Vault 与知识图谱** — 支持从本地目录、ZIP 压缩包或 GitHub / GitLab 公开与私有仓库手动/定时同步笔记，支持 `[[双向链接]]`、标题/块引用、带上下文摘要的反向链接、非多媒体文件卡片预览（PDF / UTF-8 文本）、Vault 全量导出，以及交互式力导向知识图谱（`/organization/graph`）。
- **中英双语后台、备份恢复与批量管理** — 后台支持简体中文与英文切换，配备实时统计仪表盘、热门阅读排行、多文件拖放上传、一键整站 JSON 备份导出与恢复（`/api/admin/export`、`/api/admin/import`）、右上角关联成员头像、PWA 适配，以及全集合批量管理（`POST /api/admin/bulk`）。
- **SEO、动态 OG 卡片与增强 `⌘K` 检索** — 内置 1200×630 动态 Open Graph 分享图（`/api/og`）、Google/Bing 站长验证、Umami/Plausible 隐私统计、可选无 Cookie 阅读统计（`/api/views`），以及支持分类筛选、关键词高亮与知识图谱直达的 `⌘K` 全站搜索面板。
- **原生 MCP 服务（55 个工具）** — 内置 Streamable HTTP（`/api/mcp`）与 SSE（`/api/mcp/sse`）端点与管理员 API Key 鉴权，在 `/console/integrations`提供「MCP 中心」供复制配置与检索工具目录。
- **订阅源与品牌化邮件** — 原生提供 `/rss.xml`、`/atom.xml`、`/feed.json`、`/sitemap.xml` 与 `/robots.txt`；支持 SMTP 订阅通知、严格防重复订阅（`409 Conflict`）、适配亮暗模式的 HTML 邮件模板与一键退订。
- **七语言前台与主题系统** — 前台界面内置英、简中、繁中、日、德、法、西七种语言，支持亮/深色主题切换与跟随主题的 favicon。

---

## 技术栈

| 层级 | 技术选型 |
| --- | --- |
| **前端框架** | Next.js 16（App Router、React 19、`output: "standalone"`） |
| **CMS 与数据库** | Payload CMS 3（`@payloadcms/db-postgres`、Lexical 富文本）+ PostgreSQL 16 |
| **样式与动效** | Tailwind CSS v4、Motion、GSAP、Lenis、Lucide Icons |
| **Markdown 与文档** | Unified / Remark / Rehype、KaTeX、Mermaid、Obsidian 双向链接 |
| **AI 与自动化** | `@modelcontextprotocol/sdk`（55 个工具）、`/llms.txt`、Nodemailer、Webhooks |
| **部署与测试** | Docker Compose（`amd64` / `arm64`）、Vitest、Playwright |

---

## 快速开始

### 本地开发

需要 **Node.js 22+** 与 **pnpm 12+**。

```bash
pnpm install
cp .env.example .env
# 配置 DATABASE_URL、POSTGRES_PASSWORD 以及高强度随机 PAYLOAD_SECRET

docker compose up -d --wait postgres
pnpm seed        # 可选：当 SITE_PRESET=deltropy 时写入 Deltropy 预设内容
pnpm dev
```

打开 `http://localhost:3000` 访问前台，打开 `http://localhost:3000/console` 创建首个管理员账号。

```bash
pnpm typecheck   # TypeScript 类型检查（tsc --noEmit）
pnpm test        # 运行 Vitest 单元测试与集成测试
pnpm build       # 生产构建（无需连接运行中的数据库）
```

### Docker Compose 自托管部署

```bash
# 在新机器配置好 .env 后执行
docker compose up -d --wait postgres
docker compose run --rm --build init
docker compose up -d --build web
```

官方多架构镜像（`linux/amd64`、`linux/arm64`）已发布至 `ghcr.io/deltropy/deltaprism`：

```bash
# 在 .env 中设置 DELTAPRISM_IMAGE=ghcr.io/deltropy/deltaprism:v0.2.2
docker compose pull web
docker compose up -d --no-build web
```

> [!NOTE]
> 默认情况下，`web` 监听 `127.0.0.1:3000`，PostgreSQL 绑定 `127.0.0.1:5432`，媒体文件持久化在 `deltaprism_media` 卷中。对外暴露前请务必设置高强度 `PAYLOAD_SECRET` 与 `POSTGRES_PASSWORD`，升级期间保持不变。

---

## 站点预设

通过环境变量 `SITE_PRESET` 可切换两套彼此隔离的站点预设：

- **`blank`（默认）** — 空白站点，仅初始化表结构（使用 PostgreSQL `prism` schema 与 `media/prism` 目录）。进入 `/console` 创建账号后，在站点设置配置品牌与导航，即可发布文章或自定义页面（`/p/<slug>`）。
- **`deltropy`** — 启用 Deltropy 产品页、交互式实验报告与可编辑预设页面（`deltropy-*`）。执行 `pnpm seed` 或运行 `init` 容器会补齐缺失的默认设置与预设内容，不会覆盖人工修改过的文章或草稿。使用 PostgreSQL `public` schema 与 `media` 目录。

---

## 页面路由一览

| 路径 | 说明 |
| --- | --- |
| `/` | 简约平铺或经典首页与资讯简报 |
| `/news` | 文章列表（支持搜索、分类与分页） |
| `/news/archive` | 按年 / 月展示的文章时间线归档 |
| `/news/tag/[tag]` | 标签聚合页 |
| `/developers/[slug]` | 开发者文档（后台 `Pages` 选择「开发者文档」分区） |
| `/experiments` | 实验报告档案（Stage 0 – Exp 10，后台 `Studies` 集合可全量 CRUD） |
| `/organization/members` | 公开成员与作者目录（可选开启邀请码/审批注册） |
| `/organization/graph` | 文章与引用附件的交互式力导向知识图谱 |
| `/products`、`/changelog` | 产品索引与多产品 GitHub 更新日志（离线回退内置快照） |
| `/p/[slug]` | 自定义 CMS 页面 |
| `/rss.xml`、`/atom.xml`、`/feed.json` | 订阅源（默认英文，中文追加 `?lang=zh`） |
| `/console`, `/console/login` | 工作台与账号登录 |
| `/console/library`, `/console/fields` | 内容库、批量操作、表单与版本历史 |
| `/console/newsletter`, `/console/integrations` | 简报与 Webhook 投递历史、MCP 接入 |
| `/console/media`, `/console/settings` | 媒体管理、站点外观和邮件配置 |
| `/console/security` | 双因素认证、个人访问令牌和操作审计 |

---

## 核心功能说明

### Markdown、双向链接与 Obsidian Vault

文章支持完整 Markdown（GFM 表格、任务列表、带一键复制的代码块、KaTeX 公式、Mermaid 图表）以及 Lexical 富文本：

- **Obsidian 双向链接**：支持 `[[笔记名]]`、`[[笔记名|显示文字]]`、`[[笔记名#标题]]`、`[[笔记名#^块ID]]` 以及 `![[笔记名#标题]]` 节选卡片，文末自动展示「本文引用」与带摘要的「反向链接」。
- **附件与预览卡片**：支持内嵌图片/音视频（`![[图.png|480]]`），PDF、TXT、Markdown、CSV、JSON、XML 等非多媒体文件自动渲染为支持在线预览与下载的文件卡片。
- **Vault 双向同步**：支持命令行导入（`VAULT_DIR="/path/to/vault" pnpm vault`）、后台目录/ZIP 上传，以及 GitHub / GitLab 公开或私有仓库定时同步（令牌使用 `PAYLOAD_SECRET` 派生密钥加密存储，支持冲突合并、可选自动发布与一键导出全量 Vault ZIP）。

### MCP 服务

[Argus 独立落地页示例](landings/argus/README.md)支持本地开发、独立构建、后台与 MCP 上传、预览、定时发布和回滚。

可通过 `pnpm landing`、`products_get` 和 `products_apply` 远程编辑单个产品。详见[首页风格、定时发布和本地 Agent 操作示例](deploy/README.md)。

支持在 Claude Desktop、Cursor 等 MCP 客户端中直接管理站点内容：

- **Streamable HTTP**：`https://<你的域名>/api/mcp`
- **SSE**：`https://<你的域名>/api/mcp/sse`（消息发送至 `/api/mcp/messages`）
- **鉴权方式**。管理员在 `/console/security` 为每个客户端单独创建 PAT，使用 `Authorization: Bearer <PAT>`。只读令牌仅开放部分查询工具，读写令牌可执行管理员操作。SSE 消息须使用建立连接时的同一令牌。旧版 API Key 继续有效。
- **55 个内置工具**：覆盖 `posts`、`moments`、`pages`、`studies`、`announcements`、`members`、`users`、`subscribers`、`links`、`media`、`webhooks`、`redirects`、`site_settings`、`mail_settings` 的增删改查与批量操作，以及 `site_stats` 实时统计。可在`/console/integrations` 一键复制客户端配置并测试连通性。

### 邮件订阅、成员权限与运维

- **邮件与订阅**：在「网站管理 → 邮件推送 · SMTP」配置发信参数（465 TLS / 587 STARTTLS）。同一邮箱重复订阅返回 `409 Conflict` 并提示已订阅；欢迎信、新文章通知与测试邮件采用适配亮暗模式的 HTML 模板，附带纯文本回退与一键退订。
- **成员与账号**：`Members` 与 `Users` 1:1 唯一绑定，支持按需在 `/console/login` 开启成员自助注册、邀请码与管理员审批；后台登录支持「保持登录（30 天）」。
- **备份与重定向**：可在后台工作台一键导出整站 JSON 备份（`GET /api/admin/export`），并在「重定向规则」中可视化管理 301/302/307/308 跳转。

---

## 文档与升级指南

- [自托管指南](docs/self-hosting.md) — 生产部署、环境变量与发布检查清单
- [部署与数据库迁移](deploy/README.md) — 各版本 SQL 增量升级脚本（`deploy/*.sql`）与 Nginx 错误页配置
- [主题与品牌预设](docs/themes.md) — 配色、字体、Logo 与图标定制
- [路线图](ROADMAP.md) — 已发布里程碑与后续规划（`v0.2.2` / `v0.4.0`）
- [更新日志](CHANGELOG.md) — 完整版本历史（发版前运行 `pnpm changelog:sync` 同步内置快照）
- [贡献指南](CONTRIBUTING.md) — 开发流程与 PR 规范

> [!IMPORTANT]
> 升级已有生产实例前，请务必先备份 PostgreSQL 数据库与 `deltaprism_media` 媒体卷，并在恢复副本上验证表结构迁移。

---

## 开源协议

基于 [MIT License](LICENSE) 开源。
