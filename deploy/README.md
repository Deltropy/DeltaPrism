# Docker deployment

Clone the release tag into the deployment directory. Copy `.env.example` to `.env` and configure strong random secrets, database credentials, the Compose project name and the public URL.

```sh
export COMPOSE_PROJECT_NAME=deltaprism
git clone --branch v0.2.2 --depth 1 https://github.com/Deltropy/DeltaPrism.git /www/wwwroot/deltarag.org
cd /www/wwwroot/deltarag.org
cp .env.example .env
# edit .env: POSTGRES_PASSWORD, DATABASE_URL, PAYLOAD_SECRET, NEXT_PUBLIC_SERVER_URL
# SITE_PRESET=blank for a new generic site; SITE_PRESET=deltropy for Deltropy
# DELTAPRISM_IMAGE=ghcr.io/deltropy/deltaprism:v0.2.2
docker compose pull web
docker compose up -d --wait postgres
docker compose run --rm --build init
docker compose up -d --no-build web
```

The `init` container runs Payload in development mode once to create the schema and seed the bundled bilingual articles from `content/`. With `SITE_PRESET=deltropy` it also fills missing default site settings and creates the editable preset pages (`deltropy-*`) for the developer guides and organization page. The seed is idempotent: rerunning it only fills missing items, upgrades untouched preset articles and reports to the linked Markdown version, and never overwrites saved settings, pages, drafts or editor-modified posts. It is an initialization step for a fresh database; back up existing databases and review migrations before upgrading them. The `web` container runs with `NODE_ENV=production`, so schema auto-push is disabled at runtime.

The web service binds to `127.0.0.1:3000`. Put the reverse proxy block in [`nginx/deltarag.org.conf`](nginx/deltarag.org.conf) in front of it, preserving the existing TLS certificate paths, Baota `.well-known` include and HTTPS/HTTP redirects. Keep the `deltaprism_pgdata` and `deltaprism_media` volumes across releases.

GitHub Actions verifies the application and publishes both Linux amd64 and arm64 images to `ghcr.io/deltropy/deltaprism` on version tags. Set `DELTAPRISM_IMAGE=ghcr.io/deltropy/deltaprism:v0.2.2` in `.env` to deploy a published release. The former static-site autopull timer is retired.

## v0.2.2 upgrade

For an existing v0.2.0 or v0.2.1 database, back up PostgreSQL and media and verify the scripts on a restored copy before switching builds. Stop the web service and leave PostgreSQL running. All five scripts are re-runnable in initialized `public` and `prism` schemas.

```sh
for migration in deploy/webhook-deliveries.sql deploy/newsletters.sql deploy/media.sql deploy/security.sql deploy/appearance.sql; do
  docker compose exec -T postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$migration" || exit 1
done
```

Set `DELTAPRISM_IMAGE=ghcr.io/deltropy/deltaprism:v0.2.2` in `.env`, then run `docker compose pull web` and `docker compose up -d web`. Verify sign-in, article editing, media and the Newsletter history before reopening traffic. Update bookmarks and proxy rules from `/console/records` to `/console/fields`. Use `/console/library` for collection lists. Keep the existing `PAYLOAD_SECRET` and storage mode during the upgrade.

### Appearance and navigation

The appearance migration adds a nullable JSONB column to site settings and updates local menu targets `/admin` and `/admin/login` to `/console` and `/console/login`. It keeps queries, fragments, external sites and historical revisions intact. No appearance preset is forced on upgraded sites.

In **Settings → Brand & Home**, choose paired light and dark accents, title and body fonts, adaptive or solid header, and standard or compact footer. Compact mode hides the Deltropy footer navigation. Reordering affects only the selected homepage style and preserves hidden sections. Choose **Save site settings** to publish all pending site edits.

### Account security

Keep a unique, random `PAYLOAD_SECRET` of at least 32 characters stable across replicas and restores. The authenticator secrets are encrypted using a key derived from it. Back it up separately from PostgreSQL. Replacing it without migrating encrypted data can prevent sign-in.

In **Console → Account security**, administrators can re-enter their password, scan the QR code within ten minutes and verify a six-digit code. Enrollment signs out other browser sessions. Store the ten single-use recovery codes offline. Regenerating them invalidates the previous set. Use a fresh code for each verification. Five failed factor attempts trigger a limit within a five-minute window. Password resets also require a code for enrolled accounts. Send `code` in the JSON body for `/api/admin-login`, or the `X-TOTP-Code` header for Payload login and password reset.

Create a separate named PAT per integration and copy it when issued. Send `Authorization: Bearer <PAT>` to MCP (HTTP or SSE, including message requests) or the Console posts, moments and media endpoints. Read-only tokens allow selected MCP queries and GET requests, including unpublished content. Write tokens also grant administrative MCP tools. Expiry is 1–365 days. Revoke tokens individually. Enabling two-factor authentication does not revoke existing PATs or legacy API keys.

The administrator audit view records login and security activity, Console changes, authenticated CMS changes and MCP operations. Search by action or numeric ID and filter by outcome. Audit writes are best effort and failures are logged on the server. Protect and back up the database separately for retention. These tables are outside the content export.

### Media library and storage

In `/console/media`, choose a folder for uploads or select assets and enter a path such as `Docs/Illustrations` to move them. Folders are logical. Empty folders disappear when you leave the page. Links and object keys survive moves. Supported raster uploads retain their originals and receive WebP and AVIF copies bounded to 1600 × 1600. Existing uploads are unchanged.

Use **Scan references** before cleanup. The scan covers localized content, revisions (including drafts), media relationships, landing releases, site settings and derivative filenames. Vault-managed attachments are reserved. A scan can flag plain text mentioning a filename. It cannot find off-site consumers, unsaved edits or URLs generated at runtime. Review candidates, back up media and avoid simultaneous edits during deletion. Deletion rechecks references on the server and removes derivatives. Check storage logs if a provider fails to remove an object.

`MEDIA_STORAGE=local` is the default. For a private bucket use `MEDIA_STORAGE=s3` with `S3_BUCKET` and `S3_REGION`. Supply `S3_ACCESS_KEY_ID` and `S3_SECRET_ACCESS_KEY` together or configure the SDK credential chain. Custom endpoints use `S3_ENDPOINT` and can opt into `S3_FORCE_PATH_STYLE=true`. For Cloudflare use `MEDIA_STORAGE=r2`, the bucket name, the account endpoint `https://<account-id>.r2.cloudflarestorage.com`, the key pair and region `auto`. Store credentials only on the server. Grant the application access to read, write, list and delete its own objects, including multipart uploads. Payload serves the existing public file URLs.

Changing the storage mode does **not** copy existing files. Stop writes, back up both stores and copy originals and derivatives from the active media directory into the matching bucket prefix. For Deltropy copy the files directly under `media/` into `deltropy/media/`, excluding the separate `prism/` directory. For blank installations copy `media/prism/` into `prism/media/`. Check object sizes and contents before switching. Test an existing URL, a new upload and a Vault export. To roll back, first sync any new files back to the original location, then restore the previous environment and restart the web service.

### Newsletter

Configure SMTP in Console settings. In `/console/newsletter`, choose a group or all active subscribers, order the articles, then save a preview. This stores a snapshot with addresses and content. Restrict access to backups accordingly. Preview does not send anything. Each send rechecks subscriptions, group membership, article visibility and topic preferences.

Keep the tab open during delivery. Resume queued recipients from History after an interruption. The browser requests batches of five. SMTP acceptance does not guarantee inbox delivery. A permanent RCPT rejection counts as a bounce. Record delayed delivery notices manually. Retry individual failures or filtered failures and bounces. Check SMTP logs for unconfirmed attempts before sending another issue.

### Webhook history

Before upgrading an existing deployment to a build with delivery history, back up PostgreSQL and test [webhook-deliveries.sql](webhook-deliveries.sql) on a restored copy. Apply it to the target database before starting the new web service. It adds a table and indexes to initialized `public` and `prism` schemas. It is safe to repeat. Fresh installations use the normal initialization process. There is no backfill.

Administrators can open **Console → Integrations → Webhooks** to filter attempts, inspect the event snapshot and read the first 8 KiB of a response. Treat logs as sensitive even with best-effort redaction. Logs stay in PostgreSQL until removed by the operator and are not part of Console JSON exports. A replay sends the original event again, so check the receiver before retrying a timeout. Each failed attempt can have a single retry. If that fails, use the new record. Disabled, removed or retargeted channels cannot be replayed. Redirects are logged as failures. A crash during delivery can leave a pending attempt with unknown outcome.

## v0.2.1

From v0.2.0, back up PostgreSQL and media, set `DELTAPRISM_IMAGE=ghcr.io/deltropy/deltaprism:v0.2.1`, then run `docker compose pull web` and `docker compose up -d web` in the deployment directory. No SQL changes or reseed are required. Update proxy rules and bookmarks to `/console` including its subpaths. Verify sign-in, `/console/library` and account access at `/console/fields/account`. Legacy UI paths return 404. Keep `/api/admin/*` and `/api/admin-login` available.

## v0.2.0

<a id="v020"></a>

For an existing v0.1.9 instance, back up PostgreSQL and media, set `DELTAPRISM_IMAGE=ghcr.io/deltropy/deltaprism:v0.2.0`, and apply the repeatable additive migration before starting the new image:

```sh
docker compose pull web
docker compose stop web
docker compose exec -T postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < deploy/v020-editorial-features.sql
docker compose up -d --no-build web
```

从 v0.1.9 升级时，先备份数据库与媒体卷并更新镜像标签至 `v0.2.0`，执行 `deploy/v020-editorial-features.sql` 增量脚本后重启 `web` 即可。管理后台默认入口现为 `/console`，集合表单已迁入 `/console/library`。

## v0.1.9

<a id="v019"></a>

For an existing v0.1.8 instance, back up PostgreSQL and media, keep the same Compose project, preset and secrets, and set `DELTAPRISM_IMAGE=ghcr.io/deltropy/deltaprism:v0.1.9` in the deployment environment. Run these steps from the updated checkout during a maintenance window. The migrations are repeatable. Stop on any error and check the database before continuing. Fresh installations use the initialization steps above.

```sh
docker compose pull web
docker compose stop web
for migration in argus-sections subscription-preferences product-pages product-scheduling landing-releases; do
  docker compose exec -T postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "deploy/$migration.sql" || exit 1
done
docker compose up -d --no-build web
```

从 v0.1.8 升级时，先备份数据库与媒体卷并保留原有密钥，更新镜像版本后依次执行上面五份脚本。检查首页、产品页、订阅偏好及后台版本列表。无需重新导入预设。后台 JSON 备份保留订阅偏好，不含独立页面的可执行代码包。请定期备份 PostgreSQL 并单独保存构建产物。

## Newsletter preferences

Apply [subscription-preferences.sql](subscription-preferences.sql) to an existing database before upgrading. Existing readers receive all topics until they change their preferences via a new email. Editors must enable the global mail service and publication notifications, then check the per-post option on the initial immediate publication. Draft saves, subsequent edits, bulk publication and scheduled posts do not send email.

## Argus custom sections

On existing databases, apply [argus-sections.sql](argus-sections.sql) before saving custom sections for the Argus product page or developer guide. The built-in guide works without reseeding. Seeded articles intentionally bypass subscriber notifications.

## Upgrade Deltropy from v0.1.0

Keep the existing Compose project name, database credentials, media volume and PAYLOAD_SECRET. Set `SITE_PRESET=deltropy` in the existing .env file and verify that the existing PostgreSQL data is in the public schema. Set the image to `ghcr.io/deltropy/deltaprism:v0.1.5`. Copy the existing environment file and back up the database and media volume before the upgrade. Restore the backup in an isolated database and validate the scripts first.

Stop the web service for the maintenance window while keeping PostgreSQL running. From the existing Compose project directory, apply the following scripts with psql error handling enabled.

```sh
docker compose stop web
for migration in deploy/mail-settings.sql deploy/members.sql deploy/hide-admin-entry.sql deploy/public-url.sql deploy/announcements-notified.sql deploy/member-accounts.sql deploy/sender-name.sql deploy/registration-settings.sql deploy/mcp-api-keys.sql deploy/vault-autopublish.sql; do
  docker compose exec -T postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$migration" || exit 1
done
docker compose pull web
docker compose up -d --no-build web
```

The SQL scripts add fields and tables to the existing public schema. Preserve current rows, IDs, published content, uploads, subscriber data and Vault credentials. Existing navigation choices are preserved. Run the init container only on a fresh instance. Check homepage, newsroom, article pages, members, login, site settings, SMTP configuration, feeds and existing media after startup. If deployment fails, inspect the logs and use the prior image with the retained volumes, or restore the verified backup if a database rollback is necessary.

## Upgrade from v0.1.1

Keep the existing Compose project name, database credentials, media volume and PAYLOAD_SECRET. Back up the database and media volume, restore the backup in an isolated database, and apply the v0.1.3 scripts plus the v0.1.5 scripts before starting the new image.

```sh
docker compose stop web
for migration in deploy/public-url.sql deploy/announcements-notified.sql deploy/member-accounts.sql deploy/sender-name.sql deploy/registration-settings.sql deploy/mcp-api-keys.sql deploy/vault-autopublish.sql; do
  docker compose exec -T postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$migration" || exit 1
done
docker compose pull web
docker compose up -d --no-build web
```

Set `DELTAPRISM_IMAGE=ghcr.io/deltropy/deltaprism:v0.1.5`. After startup, set the public URL in Site settings, then check homepage announcements, search, `/sitemap.xml`, feeds and mail links on each public host.

## Upgrade from v0.1.2

Set `DELTAPRISM_IMAGE=ghcr.io/deltropy/deltaprism:v0.1.5` in `.env`. Back up the existing database and media volume, then verify `deploy/member-accounts.sql`, `deploy/sender-name.sql`, `deploy/registration-settings.sql`, `deploy/mcp-api-keys.sql` and `deploy/vault-autopublish.sql` on a restored copy before applying them. The member script adds the `member` account role, requires each `members` row to reference a `users` row through `account_id` (unique, not null, cascade on delete), and adds the `allow_member_registration` site setting (default false). It aborts when existing `members` rows are missing an account link, so bind or remove those rows first. Production v0.1.2 has no member rows. The sender script adds the optional `sender_name` column to `mail_settings`.

```sh
docker compose stop web
for migration in deploy/member-accounts.sql deploy/sender-name.sql deploy/registration-settings.sql deploy/mcp-api-keys.sql deploy/vault-autopublish.sql; do
  docker compose exec -T postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$migration" || exit 1
done
docker compose pull web
docker compose up -d --no-build web
```

After startup, create or edit member profiles in `/console/library/members` only by selecting an existing backend account; one account can own at most one member profile. Enable "允许新成员注册" under Site settings → 成员 to show the registration form on `/organization/members`. Registrations create a `member` account and its linked profile automatically; `member` accounts cannot enter `/console` or read staff collections. Leave the setting off to allow only administrators to create accounts. Set "发件人名称" next to the sender address in Mail settings to control the display name shown by mail clients; subscription confirmations, post notifications and test messages use it and are sent as branded HTML with a plain-text alternative. Check `/product/deltaprism` for the latest release notes block and verify the changelog snapshot in the image matches v0.1.5.

## Upgrade from v0.1.3

Back up the existing database and media volume, set `DELTAPRISM_IMAGE=ghcr.io/deltropy/deltaprism:v0.1.5` in `.env`, and apply the v0.1.5 scripts (see the v0.1.4 → v0.1.5 section below) before pulling and recreating the web container:

```sh
docker compose stop web
for migration in deploy/registration-settings.sql deploy/mcp-api-keys.sql deploy/vault-autopublish.sql; do
  docker compose exec -T postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$migration" || exit 1
done
docker compose pull web
docker compose up -d --no-build web
```

After startup, verify the footer credit shows `Powered by DeltaPrism v0.1.5` and links to the GitHub repository, `/product/deltaprism` lists `v0.1.5`, `/console` shows the task dashboard and the drag-and-drop media uploader, and `/organization/graph` renders the knowledge graph. Follow the next sections to make the developer guides and organization page editable in Payload and to upgrade untouched preset articles to the linked Markdown version.

## Preset pages in existing Deltropy installations

No SQL migration is required for editable preset pages or the default site settings. Until `pnpm seed` runs against an existing database, the developer guides and organization page keep rendering their built-in content. To make them editable in `/console/library/pages`, back up the database and run `pnpm seed` once from a development checkout with `SITE_PRESET=deltropy` and the production `DATABASE_URL` (verify on a restored copy first). It only creates missing `deltropy-*` pages, fills empty site settings, and upgrades untouched preset articles and reports to the linked Markdown version; editor-modified posts, drafts, pages and saved values stay unchanged. Preset pages keep their original URLs (`/developers/*`, `/organization`), `/p/deltropy-*` redirects to them with HTTP 308, and unpublishing a preset page takes it offline. The admin console also adds a task dashboard and drag-and-drop multi-file uploads in Media, with alt text defaulting to the filename when left empty.

## SMTP and public URL update after v0.1.1

Back up the existing database and apply `deploy/public-url.sql` and `deploy/announcements-notified.sql` before starting the updated image. The first migration adds the site URL field in any existing public or prism schema and preserves all saved values. The second records when an announcement first became public. Set the public URL in Site settings under Branding and search, then save SMTP credentials in Mail settings. Links in confirmation and notification emails and all feeds use the saved URL, falling back to the deployment environment when it is empty.

## Upgrade from v0.1.4 to v0.1.5: subscriptions, registration, vault sync, MCP, error pages and knowledge graph

Back up the database and media volume, verify the scripts on a restored copy, then apply them to production:

```sh
docker compose stop web
for migration in deploy/registration-settings.sql deploy/mcp-api-keys.sql deploy/vault-autopublish.sql; do
  docker compose exec -T postgres sh -c 'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"' < "$migration" || exit 1
done
docker compose pull web
docker compose up -d --no-build web
```

All scripts are idempotent and target both the `public` and `prism` schemas.

- `registration-settings.sql` adds `users.approval_status` (default `approved`, so existing accounts keep working) and the site settings `require_registration_invite`, `registration_invite_code` and `require_registration_approval` (all off by default). Leave the new settings off to keep the previous registration behavior. When "注册需要邀请码" is enabled without any configured code, registration is refused until a code is saved.
- `mcp-api-keys.sql` adds Payload's API key columns (`enable_a_p_i_key`, `api_key`, `api_key_index`) to `users`. Generate a key for an administrator account in `/console/fields/account` (or the user edit page) and send it as `Authorization: Bearer <key>` or `X-API-Key: <key>`. The MCP server is available at `/api/mcp` (Streamable HTTP) and `/api/mcp/sse` (SSE, messages posted to `/api/mcp/messages`). Only administrator API keys are accepted; editor and member keys receive HTTP 403.
- `vault-autopublish.sql` adds `vault_jobs.auto_publish` (default `false`). New scheduled vault jobs enable "自动发布同步的文章" by default in the admin dialog: pushed notes are published directly instead of staying drafts. Existing jobs keep their previous draft-only behavior until the option is saved.

Email subscriptions no longer require clicking a confirmation link: a submitted address becomes active immediately and receives a welcome email branded with the site name, logo and public URL from Site settings, plus an "退订" button. Repeating an active address returns the "already subscribed" prompt without sending another email. All submitted addresses are listed in `/console/library/subscribers` (订阅列表).

The media upload failure ("There was a problem while uploading the file.") was caused by the media volume being owned by root while the container runs as `nextjs` (uid 1001). The new image entrypoint repairs ownership of `/app/media` on every start before dropping privileges, so existing volumes are fixed automatically and no manual `chown` is needed. The media library also accepts non-media files (Markdown, JSON, Office documents, archives, and similar) while still rejecting executables, HTML and script files.

The Obsidian Vault dialog exports every post, including drafts and posts without a vault path (written to `Posts/<slug>.md`, rich text converted to Markdown), and lets you pick the export language. The scheduled Git sync pulls pushed changes and, with auto-publish enabled, publishes them; posts without a vault path are linked instead of conflicting.

Published articles support Obsidian-style bidirectional links: `[[note]]` and relative or `/news/...` links resolve to internal links, and each article lists outgoing links (`本文引用`) and backlinks (`反向链接`) with the surrounding context. Non-media files referenced in Markdown render as file cards with a preview dialog (inline PDF, UTF-8 text preview, localized fallback hints) and a download button. The Organization menu gains a Knowledge Graph page at `/organization/graph` that visualizes published articles and referenced attachments as an interactive force-directed graph with search, category filters, an attachment toggle, fullscreen mode and a details panel for links, backlinks and attachments. Existing Deltropy databases get the menu entry automatically; to hide it, add a hidden `/organization/graph` link in Site settings → Navigation. Deltropy preset articles and reports now ship with connected wikilinks and expanded related reading; run `SITE_PRESET=deltropy pnpm seed` once from a development checkout (after backing up) to upgrade untouched preset posts to the linked Markdown version while keeping editor changes and drafts.

Update the Nginx server block from `deploy/nginx/deltarag.org.conf`. The added `proxy_intercept_errors on`, `error_page` entries and internal `location` blocks serve `public/500.html` through `public/504.html` when the upstream fails or times out. Apply the same directives to every server block that proxies to the web container (on the current host both `deltarag.org.conf` and `deltropy.com.conf`), then run `nginx -t && nginx -s reload`.

After startup, verify that a homepage subscription sends a welcome email immediately, a second submission shows "您已订阅" and sends nothing, `/console/login` shows the "保持登录状态" checkbox, unknown URLs render the branded 404 page, media uploads succeed for images and non-media files, `/console/fields/account` can generate an API key that authenticates `POST /api/mcp`, the Vault dialog exports all posts in the selected language, the Git job dialog shows the auto-publish option, `/organization/graph` renders the citation graph, articles show backlinks and file cards with working previews, and the preset articles link to each other after running the seed upgrade.

### 产品与落地页

已有 PostgreSQL 站点先备份，再用站点数据库连接执行 `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f deploy/product-pages.sql`。脚本补充表、索引和初始化标记，并在首次添加 is_new 字段时为 Deltropy 的 Argus 启用“新”，支持 public 与 prism，允许重复执行。升级后无需运行 seed。若同时升级订阅偏好，也要执行本目录下的 subscription-preferences.sql。

在「站点设置 → 产品 → 产品与落地页」添加、拖动、编辑或删除产品。首次打开 Deltropy 站点会显示已有五个产品，包含 Argus。保存空列表也会保留这一选择。关闭「发布页面」会让直达地址返回 404。取消「在产品列表展示」可保留直达访问，此选项不提供访问控制。

每个产品的「落地页场景」支持拖动排序。首屏、图文、滚动特写和雷达可按页面配置；Deltropy 还可复用调研演示、来源核验、本地运行和原有产品页。调研演示使用样例数据。新的动画类型仍需在代码中注册。发布地址为 `/product/<slug>`，CLI 保留 `/products/cli`。更改路径时请同步维护文章中的手写链接和重定向。

### 手动邮件

在「邮件推送」启用邮件服务并配置 SMTP，在「站点设置」填写公网地址。管理员进入「订阅列表」或「账号」，勾选记录，点击「撰写邮件」，填写主题和纯文本正文。独立的全选选项跨所有分页，忽略列表筛选。确认框显示有效人数与前十个地址。账号仅包含已审批账号，订阅列表仅包含有效订阅者。手动邮件独立于文章通知开关和文章分类偏好。

发送时保持后台页面打开。每批最多五人，每个地址单独发送，逐批复查收件人。订阅邮件附管理和退订链接。SMTP 接收数不代表进入收件箱。若中途断网，请核对邮件服务商记录再补发，避免重复投递。

### 首页风格与定时发布

首次升级先备份站点数据库，依次执行 `product-pages.sql`、`product-scheduling.sql` 和 `landing-releases.sql`，然后启动新版服务。三份脚本可重复执行。全新安装由 Payload 初始化对应结构。后续只改页面内容无需重新部署或导入预设。

在「站点设置 → 首页 → 首页风格」选择「海底白门」或「简约平铺」。空白站点保留「经典首页」作为默认风格。访问 `/?homeStyle=tiles` 或 `/?homeStyle=classic` 可临时预览，不改变保存的设置。平铺完整适配平台浅色 / 深色主题，按产品列表顺序展示，首项通栏，后续两列柔和衔接，手机单列。产品可以使用场景里的首张图片作为封面。在「站点设置 → 产品 → 产品与落地页」展开产品，勾选「在产品卡片中显示“新”」即可在产品卡片中显示橙色非衬线字样。MCP 的 product.isNew 对应此选项。Deltropy 预设仅为 Argus 默认开启，重复执行升级脚本会保留已保存的开关。

在「站点设置 → 产品」展开某项，勾选「发布页面」，填写「定时发布」并保存。同一路径保留当前上线版本，首次发布前地址返回 404。按服务端时间在到期后的新请求中切换，已打开的页面需要刷新。若站点外层配置了 HTML 缓存，需要相应调整缓存策略。留空会立即上线，取消勾选会立即下线。此设置只控制该产品的内容，不会定时发布其他站点设置或发送文章通知。

### 本地 Agent 管理远程产品

用 Git 保存 JSON 文件的历史，用远程实例的 MCP 接口应用内容。前提是目标实例已部署此版本。需要增加新的 React 组件或动效时，仍需提交代码并部署。命令不会上传本地图片，场景中应填写目标实例可访问的资源地址。

在本地终端或 CI 的密钥管理中设置 `DELTAPRISM_URL`（如 `https://example.org`）与 `DELTAPRISM_API_KEY`（目标管理员的 API Key）。密钥不要写入产品文件或 Git。命令仅接受 HTTPS 或本机回环 HTTP。

```bash
pnpm --silent landing list
pnpm --silent landing pull argus > argus.json
# 编辑 argus.json 的 product，保留 revision。先查看预检结果
pnpm --silent landing plan argus.json
# 确认目标域名和差异后应用，将返回的新版本写入另一个文件
pnpm --silent landing apply argus.json > argus.next.json && mv argus.next.json argus.json
```

新建时使用下列结构，`revision` 设为 `new`。用 `live: true` 和带时区的 ISO 8601 日期安排上线。示例时间请替换为实际计划时间。

```json
{
  "revision": "new",
  "product": {
    "slug": "atlas", "name": "Atlas", "live": true, "listed": true,
    "publishAt": "2030-05-01T09:00:00+08:00",
    "scenes": [
      {"kind": "hero", "heading": "Atlas", "bodyZh": "将项目变化汇总到一个地方。"},
      {"kind": "story", "heading": "What changed?", "headingZh": "最近有哪些变化？"}
    ]
  }
}
```

Agent 也可以直接调用 `products_get` 和 `products_apply`。后者接收 `slug`、`operation`（create、update 或 delete）、`expectedRevision` 和完整的单个 `product`，删除时省略 product。默认预检回滚，传入 `apply: true` 才提交。版本冲突时重新拉取到不同文件，合并差异，再预检。更新只替换指定路径的产品，其他产品保持原样。

`pnpm --silent landing delete argus.json` 只预览删除。确认后加 `--apply` 会立即删除该产品及其计划版本。恢复旧版时将 Git 里的 product 内容合并到最新拉取的文件，保留远程当前 revision，再预检并应用。

## 独立落地页发布

已有实例先备份 PostgreSQL，按顺序补齐 `product-pages.sql`、`product-scheduling.sql`、`landing-releases.sql`，然后升级一次主站。最后一份脚本创建版本表和索引，可重复执行，支持 public 与 prism。全新安装由 Payload 初始化。无需重新导入预设。后续只改落地页组件时，仅构建并上传对应页面。

```bash
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f deploy/landing-releases.sql
pnpm --dir landings/argus install --frozen-lockfile
LANDING_VERSION=1.2.0 LANDING_SOURCE="$(git rev-parse HEAD)" pnpm --dir landings/argus build
```

参见 [Argus 工程与 SDK](../landings/argus/README.md)。先在「站点设置 → 产品与落地页」中建立产品。没有独立版本时展示 CMS 页面。产品是否上线仍由站点设置控制，代码版本单独排期。版本与产品 ID 和路径绑定，更改路径后需要为新路径上传。删除产品不会删除版本表中的历史包。

### 后台

管理员进入 `/console/library/landing-releases`，选择产品，上传 JSON 后打开预览。留空时间可立即发布，选择时间后按钮变为定时发布，时间按浏览器时区输入。可取消排期、回滚到历史版本或恢复 CMS。预览链接需要管理员登录。脚本或样式加载失败、注册失败或加载超过 15 秒时，公开页面回退到 CMS。预览页显示错误。

**只上传经过审核的可信代码。** 预览和发布都会在主站同源执行脚本，管理员 API Key 具备发布代码的权限。第三方内容请使用「第三方沙箱」和 HTTPS 地址，仅开放脚本权限，禁用同源访问。目标站点须允许嵌入。数据库保存完整包和 SHA-256 摘要，每包上限 4 MiB，反向代理需为请求封装预留余量。不要对预览和版本资源启用共享缓存。

### 本地 Agent 与 MCP

按上节配置 `DELTAPRISM_URL` 和 `DELTAPRISM_API_KEY`，确认目标实例后运行。以下 42 为上传返回的示例版本 ID，41 为历史版本 ID。每条切换命令根据当前状态选用。

```bash
pnpm --silent landing push landings/argus/dist/argus.json
pnpm --silent landing versions argus
pnpm --silent landing preview 42
pnpm --silent landing publish 42 2030-05-01T09:00:00+08:00
pnpm --silent landing cancel 42
pnpm --silent landing publish 42
pnpm --silent landing rollback 41
pnpm --silent landing restore 41
```

| MCP 工具 | 参数与效果 |
| --- | --- |
| `landing_upload` | `{artifact}` 上传草稿。第三方页面的 artifact 使用 `{api:1, slug, version, externalUrl}` |
| `landing_versions` | `{slug}` 查询版本、状态、摘要和时间 |
| `landing_preview` | `{id}` 返回管理员预览路径 |
| `landing_release` | `{id, action, at?}`，action 为 publish、cancel、rollback 或 restore。只有 publish 接受带时区的未来时间 at |

每个产品只保留一个待发布版本，另行发布前先取消原计划。主站在页面请求时按服务器时间选择到期版本，无需后台定时任务，已经打开的页面刷新后才会切换。回滚和恢复 CMS 都会取消待发布计划。回滚只切换代码包，产品文案独立管理。已发布版本的包内容不可修改，回滚会更新该版本的生效时间。保留 Git 源码和构建产物以便复核。
