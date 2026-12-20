# DeltaPrism

当前版本 `v0.1.7`。

DeltaPrism 是可自托管的官网与博客。默认使用空白站点，首次运行初始化容器只建立表结构。进入 `/admin` 创建首个账户，在站点设置中填写组织名称、首页文案和导航，在 Posts 发布文章。自定义页面地址为 `/p/页面标识`。

### 站点预设

`SITE_PRESET=blank` 仅展示自己的内容。Deltropy 官网部署请在升级前设置 `SITE_PRESET=deltropy`，重建容器后启用下表中的专用页面。只有在该模式下执行 `pnpm seed` 或运行 init 容器才会写入示例文章、补齐 Deltropy 默认站点设置，并把开发者指南与组织页创建为可在后台编辑的页面（`deltropy-*`）。重复执行只补齐缺失项，并把未被修改的预设文章与实验报告升级为带双向链接的 Markdown 版本，不会覆盖已保存的设置、页面、草稿或人工修改过的文章。Deltropy 使用 PostgreSQL 的 public 模式和 media 目录，空白站使用 prism 模式和 media/prism 目录。切换预设后重启并为新预设运行一次初始化。旧版空白站若已在 public 存有数据，请先备份并单独迁移站点数据和媒体。两套站点应使用各自的 PAYLOAD_SECRET。

### 成员与作者

Deltropy 旧库升级前备份并应用 [成员升级脚本](deploy/members.sql)。成员资料必须绑定后台账号：在后台「组织 → 成员」新建或编辑成员时，必须从 Users 中选择一个已有账号，一个账号只能绑定一位成员，缺少账号或重复绑定会被拒绝；删除账号会一并删除对应资料。先在 Users 中创建账号，再在「组织 → 成员」绑定并维护公开资料。在 Posts 侧栏按署名顺序选择作者，未选择时使用原有署名。成员列表开关只控制目录展示。新闻默认显示为一级菜单，已保存过导航偏好的站点可以在站点设置中开启。

站点设置「网站管理 → 站点设置 → 成员 → 允许新成员注册」默认关闭。开启后，公开成员页 `/organization/members` 显示注册表单：访客填写姓名、邮箱和至少 8 位密码，系统创建角色为 `member` 的后台账号并自动生成绑定的成员资料。`member` 账号可登录但不能进入 `/admin`，也无法读取员工集合、订阅者、站点设置或 Vault 接口；关闭开关后注册接口返回 403，成员页不再显示表单。同一页签下的「注册需要邀请码」与「管理员审批注册请求」默认关闭，可单独或同时开启：开启邀请码后必须填写「注册邀请码」中列出的任意一个邀请码（多个邀请码用逗号或换行分隔，留空时无法注册）；开启审批后新账号进入「待审批」状态，不能登录且不会生成公开成员资料，管理员在「后台账号」中把「审批状态」改为「已通过」后即可登录并自动创建成员资料。已有数据库升级需先备份并应用 [注册设置升级脚本](deploy/registration-settings.sql)。后台登录页勾选「保持登录状态」可将登录有效期延长到 30 天。从 v0.1.2 升级请先备份、在测试库验证后应用 [成员账号升级脚本](deploy/member-accounts.sql)；若库中已有未绑定账号的成员行，脚本会中止，需先补齐账号关联或清理。

### 邮件与订阅源

设置稳定且随机的 `PAYLOAD_SECRET`。公网地址可在后台「网站管理 → 站点设置 → 品牌与搜索 → 站点公网 URL」填写（如 `https://example.com`），留空沿用部署环境的 `SITE_URL` / `NEXT_PUBLIC_SERVER_URL`。现有 v0.1.1 实例需先应用 [公网 URL 升级脚本](deploy/public-url.sql) 和 [通知升级脚本](deploy/announcements-notified.sql)。升级前备份数据库，在测试库验证后对已有 v0.1.0 库执行 [邮件升级脚本](deploy/mail-settings.sql)。从 v0.1.2 升级还需应用 [发件人名称升级脚本](deploy/sender-name.sql)。后台“网站管理 → 邮件推送 · SMTP”填写主机、端口、发件地址、发件人名称（可选，显示在收件人邮箱中）、登录名和授权码。465 使用 TLS，587 使用 STARTTLS。更改服务器或账户时重新输入授权码。保存并启用后，访客在页面输入邮箱提交即立即生效，无需再点击邮件中的确认链接；同一邮箱重复提交会提示“您已订阅”，不会重复发送邮件。启用文章通知后，从草稿发布文章会给所有已订阅邮箱发送推送邮件。后台「订阅列表」展示所有提交过的订阅邮箱、语言、状态与提交时间。已有启用的订阅记录继续接收通知。

阅读器可订阅 `/rss.xml`、`/atom.xml` 或 `/feed.json`，默认英文，中文追加 `?lang=zh`。站点同时提供 `/sitemap.xml` 与 `/robots.txt`。开发者指南 `/developers/feeds` 中的命令默认使用上方配置的站点公网地址，未配置时回退到部署环境变量。保存 SMTP 后，可在邮件设置里向自己的邮箱发送测试信。订阅成功通知、文章通知和测试邮件使用带站点强调色、适配亮暗模式的 HTML 模板，并附带纯文本版本；发件人名称、站点名称、Logo 与公网地址会显示在邮件中。订阅成功通知与文章推送邮件带有「退订」按钮，点击后立即取消订阅。

公开 REST 只返回已发布页面和勾选了「在成员页展示」的成员，且不会返回绑定的账号信息。Webhook 仅管理员可配置。

## Stack

- Next.js 16 (App Router, React 19, `output: "standalone"`)
- Payload CMS 3 and PostgreSQL 16 for posts, pages, media, subscribers, and webhooks
- Git content in `content/studies` for Stage 0 through Exp 10
- Tailwind CSS v4, Motion, GSAP, Lenis
- Docker Compose for a self-hosted copy

Interface copy covers English, Simplified Chinese, Traditional Chinese, Japanese, German, French, and Spanish.

## Pages

| Path | What it is |
| --- | --- |
| `/` | Full-viewport homepage, then the briefing |
| `/news` | Editorial posts |
| `/products` | Product index |
| `/product/deltarag` | DeltaRAG Studio narrative, demo, evidence, quickstart |
| `/products/studio` | Redirect to DeltaRAG Studio |
| `/products/cli` | `pip install deltarag` landing and real subcommands |
| `/product/deltaseed` | SaaS base: identity, SSO, usage, billing |
| `/product/deltaprism` | This project, with latest release notes |
| `/developers/studio`, `/developers/cli` | 本地部署与命令行同步 |
| `/developers/seed`, `/developers/prism`, `/developers/feeds` | 工作空间、站点部署和订阅源接入 |
| `/experiments` | Eleven studies |
| `/changelog` | Release notes for DeltaRAG Studio, DeltaSeed and DeltaPrism |
| `/organization` | Brand lines and contact (Deltropy preset) |
| `/organization/members` | Public team and author directory |
| `/organization/graph` | Knowledge graph of article links and referenced attachments |
| `/admin` | Payload console |

`/product/deltaprism` displays the latest DeltaPrism release notes. The offline snapshot lives in `content/changelog/deltaprism.md`; run `pnpm changelog:sync` before tagging a release to copy `CHANGELOG.md` into it. The page also refreshes live from the GitHub changelog and falls back to the snapshot when offline. `/changelog` lets readers switch between DeltaRAG Studio, DeltaSeed and DeltaPrism release histories; each product loads its own GitHub changelog with bundled snapshots in `content/changelog/` as fallback, and the selected product is kept in the `?product=` query parameter.

Cover art does not carry a text label in the corner. The header uses the [Deltropy symbol](public/logo.svg) with blue dots forming a dark navy D. See the [theme guide](docs/themes.md).

## 后台配置

在 Announcements 中新增通知并启用，即可在两套预设的首页顶部展示。发布时间留空立即显示，设置未来时间则到期显示，取消启用后下线。可以为通知填写各语言标题和可选跳转链接。访客可以点击通知上的关闭按钮隐藏单条通知，关闭记录保存在浏览器本地存储中，之后访问不再显示该条通知；新发布的通知仍会正常出现。已打开的首页每 30 秒检查一次通知，切回页面时立即检查。到期后服务器会在约 30 秒内处理通知，并向已订阅 `announcement.published` 的 Webhook 发送一次通知。已有库升级时应用 [通知升级脚本](deploy/announcements-notified.sql)。

登录 `/admin/globals/site-settings` 后可以编辑品牌、首页、导航、产品、内容与订阅、页脚与联系。保存后刷新公开页面查看。站点设置对外可读，勿填写密钥。

- 在“品牌与搜索”中分别设置亮色、深色标签页图标及七种语言的网站标题。页面标题自动使用当前语言的页面名称或文章标题，并跟随主题切换 favicon。Deltropy 预设附带品牌图标和默认 SEO 搜索摘要，空白站点的图标和摘要由管理员自行配置。
- 在“导航”中拖动菜单条目调整顺序。默认勾选“显示新闻”。组织菜单包含成员与知识图谱入口；已有数据库即使没有保存这两条链接也会自动补齐，若要在已保存的导航中隐藏知识图谱，可添加一条指向 `/organization/graph` 并勾选“隐藏”的菜单条目。开启“隐藏前台后台入口”后，公开页面不显示后台链接，仍可通过 `/admin` 登录。
- 在“成员”中控制成员注册：允许新成员注册、注册需要邀请码（可填写多个邀请码）与管理员审批注册请求；开启审批后，在“后台账号”中把新成员的“审批状态”改为“已通过”即可允许登录。后台登录页勾选“保持登录状态”可将登录有效期延长到 30 天。
- 未知地址与缺失文章显示品牌化 404 页面；前台运行时异常显示 500 错误页，可重试或返回首页；Nginx 网关错误（500/502/503/504）使用 `public/` 下的静态错误页，配置见 [Nginx 示例](deploy/nginx/deltarag.org.conf)。
- 在“内容与订阅”中添加自定义段落，按页面分别填写中英文标题、正文和链接。Deltropy 预设的开发者指南（`deltropy-studio`、`deltropy-cli`、`deltropy-seed`、`deltropy-prism`、`deltropy-feeds`）与组织页（`deltropy-organization`）初始化后写入 Pages，可在后台编辑各语言标题、简介和富文本区块（独立成段的等宽文本渲染为代码片段）。预设页继续使用 `/developers/*` 与 `/organization` 原网址，`/p/deltropy-*` 会 308 跳转到原网址；取消发布后页面下线，但预设页的 slug 不可修改且不能删除。尚未写入预设页的旧库继续显示内置指南内容，运行一次 `pnpm seed` 即可在后台编辑。普通页面发布后通过 `/p/slug` 访问。
- 媒体库列表上方支持拖放或一次选择多个文件上传，失败项可单独重试；支持图片、音视频、PDF、Office 文档、Markdown、JSON、压缩包等任意文件，可执行文件、HTML 与脚本会被拒绝；替代文本留空时自动使用去掉扩展名的文件名。后台支持简体中文与英文切换（`/admin/account`），右上角自动显示当前账号关联成员的头像；工作台提供实时统计、一键导出整站 JSON 备份（`/api/admin/export`）与全集合快捷入口，各集合列表均支持勾选后批量管理（包括批量设置文章作者、分类、标签、发布状态与删除，批量审批账号等，对应 `POST /api/admin/bulk`）。常规文章、开发者文档（`Pages` 中分区选「开发者文档」）与实验报告（`Studies` 集合）均支持后台全量 CRUD，并在前台统一使用左侧「作者 + 目录」边栏；文章支持定时发布、`/news/archive` 归档与 `/news/tag/[tag]` 标签页，站点设置支持按需开启 Giscus / Waline / Twikoo 评论与站内 301/308 重定向规则管理。前台与后台均已支持 PWA。
- 页脚默认显示 `Powered by DeltaPrism v0.1.7`，其中 `DeltaPrism v0.1.7` 是蓝色链接，点击打开 GitHub 仓库，版本号取自当前构建的 `package.json`。在站点设置中将「底部署名」改为其他内容则按原样显示。
- 配置数据库后，公开文章来自 Posts 中已发布的记录。取消发布后，文章会从资讯、搜索和订阅源移除。未配置数据库时，只有 Deltropy 预设会展示随项目附带的文章。
- 现有生产数据库升级前请先备份并在测试库审阅和应用 Payload 迁移。新增站点设置和文章元数据需要对应的数据表和字段。开发模式自动同步表结构。

### MCP 服务

后台首页会显示当前实例的 MCP 接口地址，可在支持 MCP 的客户端（Claude Desktop、Cursor 等）中配置：

- Streamable HTTP：`https://你的域名/api/mcp`
- SSE：`https://你的域名/api/mcp/sse`（消息自动发送到 `/api/mcp/messages`）

鉴权使用管理员账号的 API Key：打开 `/admin/account`（或「后台账号」中编辑管理员账号），在 API Key 区域生成并复制密钥，请求时发送 `Authorization: Bearer <API Key>`（也支持 `X-API-Key` 或 `users API-Key`）。只有管理员角色的 Key 可以通过鉴权，编辑者或成员账号的 Key 返回 403。

可用工具共 45 个，涵盖文章读写与批量编辑/删除（`posts_*`、`posts_bulk_update`、`posts_bulk_delete`）、页面（`pages_*`）、实验报告（`studies_*`）、首页通知（`announcements_*`）、成员与账号审批（`members_*`、`users_list`、`users_approve`）、订阅列表（`subscribers_*`）、友情链接（`links_*`）、媒体库（`media_*`）、Webhook（`webhooks_*`）、重定向规则（`redirects_*`）、站点与邮件设置（`site_settings_*`、`mail_settings_*`）、实时统计（`site_stats`）以及跨集合批量操作（`collection_bulk_action`）。后台侧栏与工作台内置「MCP 接入」弹窗，支持一键复制端点与客户端配置并在线测试连通性。已有数据库升级需应用 [MCP API Key 升级脚本](deploy/mcp-api-keys.sql)。

## Local development

Use a current Node 22 patch release and pnpm 12 for development and tests.

```bash
pnpm install
pnpm dev
```

Open `http://localhost:3000`. Without a database, the blank preset shows an empty blog. `/admin` and CMS-backed pages need PostgreSQL:

```bash
cp .env.example .env
# Match DATABASE_URL to POSTGRES_PASSWORD and set PAYLOAD_SECRET
docker compose up -d --wait postgres
pnpm seed
pnpm dev
```

`pnpm build` uses placeholder database credentials and does not require a live server. `pnpm typecheck` runs `tsc --noEmit`.

## Self-hosting

```bash
# After configuring .env on a fresh machine
docker compose up -d --wait postgres
docker compose run --rm --build init
docker compose up -d --build web
```

The web process listens on loopback port 3000 by default. The initialization container creates the schema and optionally seeds the Deltropy preset; use it for initial installation and review schema changes before upgrading existing databases. Tagged images are published to ghcr.io/deltropy/deltaprism. Set DELTAPRISM_IMAGE to a versioned image and run docker compose pull web followed by docker compose up -d --no-build web. Postgres is bound to `127.0.0.1:5432`. Media is stored in the `deltaprism_media` volume. Configure strong `PAYLOAD_SECRET` and `POSTGRES_PASSWORD` before exposing a fresh installation. Preserve these values during upgrades.

Deployment notes for the existing deltarag.org host live in [`deploy/README.md`](deploy/README.md). The longer design plan is [`ROADMAP.md`](ROADMAP.md). Release history for this repository is [`CHANGELOG.md`](CHANGELOG.md). Product changelogs are rendered on `/changelog` from snapshots in `content/changelog/`.

See [self-hosting](docs/self-hosting.md) and [contributing](CONTRIBUTING.md) for initialization, checks and deployment details. In the Deltropy preset, seeding adds bundled bilingual articles, fills missing default site settings and creates editable preset pages in Payload. Blank installations begin with an empty database schema.

## License

MIT. See [LICENSE](LICENSE).

## 文章格式

在 Posts 中为当前语言填写 Markdown，保存草稿或发布。正文留空时继续使用该语言的富文本。支持 GitHub 风格表格、任务列表、代码块、行内及独立公式。Mermaid 使用本地依赖按需渲染，不接受内联配置，语法错误时展示原文。原始 HTML 不作为可执行内容插入。

````markdown
## 示例
行内公式 $E=mc^2$。

$$
\int_0^1 x^2\,dx = \frac{1}{3}
$$

```mermaid
flowchart LR
  A[草稿] --> B[发布] --> C[订阅]
```
````

新增的文章 Markdown、首页中文标题字段需要先同步数据库结构。已有生产库请在备份后审阅并应用迁移。

### 双向链接、附件卡片与知识图谱

Markdown 正文支持 Obsidian 风格的双链：`[[笔记名]]`、`[[笔记名|显示文字]]`、`[[笔记名#标题]]` 和相对路径链接会解析为站内文章地址，`/news/<slug>` 或直接粘贴的 `/api/media/file/...` 地址同样会被识别。文章底部会列出「本文引用」与「反向链接」，反向链接附带引用处所在段落或列表项的摘要。

非多媒体文件在正文中被引用时（`![[report.pdf]]`、`[[archive.zip]]`、`[手册](manual.txt)` 或直接链接），会渲染为文件卡片，显示文件类型、大小、预览与下载按钮。点击预览会打开弹窗：PDF 直接内嵌显示，TXT、Markdown、CSV、JSON、XML 等 UTF-8 文本在线解码展示；无法解析的二进制文件、超过 256 KB 的文本、暂不支持的类型或加载失败时，会显示对应的提示文字并保留下载按钮。

组织菜单中的「知识图谱」页面（`/organization/graph`）把已发布文章与它们引用的附件绘制成可交互的力导向图谱：支持拖动节点、平移缩放、搜索标题/标签/文件名、按分类筛选、显示或隐藏附件、全屏查看；点击节点可在侧栏查看摘要、引用、反向链接和引用附件，双击文章节点直接打开文章，选中的节点会写入 `?focus=` 便于分享。Deltropy 预设的五篇专栏文章与十一份实验报告已内置相互引用与相关阅读。

### Obsidian Vault 与文章封面

在文章后台填入笔记路径（例如 `Guides/Start.md`）和别名，或从本地导入。只对自己有权公开的资料运行第二条命令。命令行写入时会把新笔记保存为草稿，**引用的附件会立即公开**。后台首页和侧栏均有 Obsidian Vault 入口，命令行使用相同的比对逻辑。

```sh
VAULT_DIR="/path/to/vault" pnpm vault
VAULT_DIR="/path/to/vault" VAULT_IMPORT=drafts pnpm vault
```

后台可选择文件夹、ZIP，或 GitHub / GitLab 公开或私有仓库 HTTPS 地址（可选分支、标签、子目录）。预览能查看正文与源码、双链、未解析引用和附件。确认导入时会重新比对来源和后台。每批最多 2000 个文件、64 MB，每篇 Markdown 最多 2 MB。

#### 私有仓库和定时同步

在后台打开 Obsidian Vault → Git 仓库，填写仓库地址和只读访问令牌。不要把令牌放在 URL 中。GitHub 使用限定到目标仓库的 Contents 读取权限，GitLab 使用能读取仓库归档的只读 API 令牌。仅预览、手动导入时不保存令牌。保存定时任务时，服务端使用 PAYLOAD_SECRET 派生的密钥加密令牌，绑定当前账户和仓库。设置至少 32 个字符的随机密钥，轮换后重新填写令牌。

- 每个账户一个定时任务，间隔 5 到 43200 分钟。常驻 Next.js 进程每 30 秒检查到期任务，服务停止时暂停，重新启动后补跑到期任务一次。可查看结果、立即执行或移除任务。多实例使用 PostgreSQL 咨询锁避免同时写入。
- 每轮下载归档并比较内容摘要，跳过冲突，不向 Git 推送。勾选「自动发布同步的文章（直接上线）」（新建任务默认勾选）后，新增和更新的笔记会直接发布上线，未改动的草稿也会在下次同步时发布；取消勾选则只写入草稿。Git 导入和定时同步默认关闭公开附件，开启后即使文章仍是草稿，附件也能被公开访问。
- 点击「预览导入」读取当前来源。冲突笔记支持保留后台、采用来源或手动合并 Markdown，手动合并沿用后台元数据。附件显示双方 SHA-256，可保留或替换。确认后同一对版本不会重复冲突，任一侧再次修改会重新比较。
- 导入过程是逐项写入，中断后重新预览并核对剩余项目。已有同名记录且没有历史摘要时，不自动覆盖。

同一路径代表同一份内容。仅新增或更新自上次导入后未被后台改写的内容，遇到冲突可在预览页查看差异并逐项处理。没有历史摘要的旧记录如与来源不一致也会被保护。源文件删除或移动不会删除后台记录。点击「导出 Vault」会把后台所有文章（包括草稿和未关联 Vault 路径的文章）按所选语言打包为 ZIP：已关联的笔记保留原路径，其余导出到 `Posts/<slug>.md`，富文本正文自动转换为 Markdown，frontmatter 写入 title、slug、lang、tags、aliases 与 description，并附带带 Vault 路径的媒体附件。把解压后的 `Vault/` 目录作为 Obsidian 库（或仓库子目录）提交并推送到 Git 仓库后，定时同步会把修改和新文章拉取并更新到后台。不同仓库共用路径空间，建议使用不同的顶层文件夹。

导入会忽略隐藏目录和符号链接，读取 YAML 的 title、slug、aliases、tags、description、lang（en 或 zh-CN）。未填写 slug 时按文件名生成（英文文件名转为短横线连接的 slug，无法生成时使用 `note-` 前缀的稳定标识）。预览时检查未解析的路径。重名笔记宜写出完整路径。仅已发布的目标可链接，正文底部列出「本文引用」与带上下文摘要的反向链接。

- `[[Guides/Start#安装|安装指南]]`、`[[Start#^step1]]` 指向标题和段落块，段末写 ` ^step1`。
- `![[Start#安装]]` 显示笔记节选卡片，最多 320 字符，不递归展开。
- `![[图.png|480]]`、`![[示例.mp4]]`、`![[录音.wav]]` 内嵌媒体；PDF、TXT、CSV、ZIP 等非多媒体文件显示为可预览和下载的文件卡片。也支持 Markdown 相对路径与直接文件链接。
- 自动封面按文章标识和类别生成，后台可指定柔雾、晨光、深海或暮色。上传自定义封面后优先使用原图。

生产环境需先创建 vault-jobs 集合的数据库结构，并迁移 Posts 的 coverStyle、vaultPath、aliases、vaultHash、vaultMeta 及 Media 的 vaultPath、vaultHash 字段和对应版本表。已有 v0.1.4 数据库启用自动发布需应用 [Vault 自动发布升级脚本](deploy/vault-autopublish.sql)。

### 从 v0.1.4 升级

保留现有环境密钥、数据库与媒体卷，备份数据库与媒体卷并在恢复副本验证后，应用 [注册设置升级脚本](deploy/registration-settings.sql)、[MCP API Key 升级脚本](deploy/mcp-api-keys.sql) 和 [Vault 自动发布升级脚本](deploy/vault-autopublish.sql)，将镜像切换到 `ghcr.io/deltropy/deltaprism:v0.1.5` 并更新 Nginx 错误页配置。新镜像启动时会自动修复媒体卷目录权限（旧版本因媒体卷归属 root 导致上传报错），无需手工 chown。已有 Deltropy 库可在备份后用开发环境连接同一数据库运行一次 `SITE_PRESET=deltropy pnpm seed`，把未被修改的预设专栏文章与实验报告升级为带双向链接的 Markdown 版本（人工修改过的文章与草稿保持不变）。升级后可验证：知识图谱页面与组织菜单入口、文章底部的本文引用与反向链接、非多媒体文件的卡片预览与下载、媒体库上传图片与非多媒体文件、`/admin` 首页的 MCP 接口信息、在 `/admin/account` 生成 API Key 后调用 `/api/mcp`、Obsidian Vault 导出全部文章并选择导出语言，以及 Git 定时同步的自动发布选项。详细步骤见 [部署指南](deploy/README.md)。

### 从 v0.1.3 升级

保留现有环境密钥、数据库与媒体卷。备份数据库与媒体卷并在恢复副本验证后，应用 [注册设置升级脚本](deploy/registration-settings.sql)、[MCP API Key 升级脚本](deploy/mcp-api-keys.sql) 和 [Vault 自动发布升级脚本](deploy/vault-autopublish.sql)，将镜像切换到 `ghcr.io/deltropy/deltaprism:v0.1.5` 后重建并启动 Web 容器，即可获得后台仪表盘、媒体库拖放上传、可编辑预设页面、页脚版本链接、订阅与注册增强、MCP 服务、知识图谱与新版更新日志；同时同步 Nginx 错误页配置。已有 Deltropy 站点如希望在后台编辑开发者指南与组织页，可在备份后用开发环境连接同一数据库运行一次 `SITE_PRESET=deltropy pnpm seed`；它只创建缺失的 `deltropy-*` 页面、补齐为空的站点设置，并把未被修改的预设文章与报告升级为带双向链接的 Markdown 版本，不覆盖人工修改过的文章和设置。详细步骤见 [部署指南](deploy/README.md)。

### 从 v0.1.2 升级

保留现有环境密钥、数据库与媒体卷。备份数据库与媒体卷，在恢复副本验证后依次应用 [成员账号升级脚本](deploy/member-accounts.sql)、[发件人名称升级脚本](deploy/sender-name.sql)、[注册设置升级脚本](deploy/registration-settings.sql)、[MCP API Key 升级脚本](deploy/mcp-api-keys.sql) 和 [Vault 自动发布升级脚本](deploy/vault-autopublish.sql)，将镜像切换到 `ghcr.io/deltropy/deltaprism:v0.1.5` 后启动并同步 Nginx 错误页配置。检查 `/product/deltaprism` 的更新日志、成员页、邮件设置、知识图谱与 MCP 接口。详细步骤见 [部署指南](deploy/README.md)。

### 从 v0.1.1 升级

保留现有环境密钥、数据库与媒体卷。备份后在恢复副本验证，再依次应用 `deploy/public-url.sql`、`deploy/announcements-notified.sql`、`deploy/member-accounts.sql`、`deploy/sender-name.sql`、`deploy/registration-settings.sql`、`deploy/mcp-api-keys.sql` 和 `deploy/vault-autopublish.sql`，并将镜像切换到 `ghcr.io/deltropy/deltaprism:v0.1.5`。详细步骤见 [部署指南](deploy/README.md)。

### 从 v0.1.0 升级

已有 Deltropy 站点需显式设置 `SITE_PRESET=deltropy`。保留现有环境密钥、数据库与媒体卷，在备份的恢复副本验证迁移后按 [部署指南](deploy/README.md) 应用全部 SQL 增量升级，并将镜像切换到 `ghcr.io/deltropy/deltaprism:v0.1.5`。
