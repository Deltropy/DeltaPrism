# Changelog

## v0.2.2 — 2026-12-24

### Upgrade

- **Existing installations need five migrations.** Back up PostgreSQL and media, stop the web service and follow the [v0.2.2 upgrade guide](deploy/README.md#v022-upgrade) before starting the new image. Run the Webhook, Newsletter, media, security and appearance scripts in that order. Both initialized presets are covered. Fresh installs use the normal setup.
- **Update Console bookmarks.** Use `/console/library` for lists and bulk actions and `/console/fields` for full forms and revisions. The former `/console/records` paths are retired. Keep `/api/admin/*` and `/api/admin-login` available.
- **Keep your existing PAYLOAD_SECRET.** Authenticator keys depend on it. Back it up separately. Existing API keys continue to work. Local media storage remains the default. Switching to S3 or R2 does not copy existing files.

### Added

- **Argus updates**. Open `/changelog?product=argus` to see the ten most recent main-branch commits grouped by date. They appear under the initial Argus version `v0.1.0` with links to GitHub and a bundled fallback for offline reading.
- **Newsletter delivery history**. Arrange up to 30 published posts, choose a subscriber group and preview an issue before sending. Resume queued recipients, review individual attempts, record bounces and retry failures. Each batch checks current subscriptions, topic preferences and post visibility.
- **Webhook delivery history**. Filter attempts by event and status in Integrations. Inspect the event snapshot, response excerpt and elapsed time. Replay a failed event against the original active destination and follow the next attempt separately.
- **Account security**. Administrators can enroll a TOTP authenticator, regenerate single-use recovery codes and review audit events. Enabling two-factor authentication signs out other browser sessions. Password resets also require a code for enrolled accounts.
- **Personal access tokens**. Name, expire and revoke individual read-only or read/write tokens. Use them with MCP over HTTP or SSE and the Console posts, moments and media APIs. SSE messages must use the credential that opened the session.
- **Media management**. Organize uploads in logical folders, move assets in batches and check references before cleanup. New supported images receive WebP and AVIF variants. Optional S3 and Cloudflare R2 storage also supports Vault attachments.
- **Brand and homepage controls**. Preview font combinations and paired light and dark accents, choose a header and footer style, and arrange the classic and tiled homepages independently. The ocean doorway remains first on the classic Deltropy homepage.

### Changed

- **Writing and publishing**. Moments now use the single-pane visual editor. Article settings include author profiles, a byline, cover, reading time and aliases. Resolve wiki links while writing and inspect incoming links. The DeltaPrism product walkthrough now demonstrates the single-pane editor.
- **Content library**. Manage up to 100 records per bulk action. Open full fields and version history inside the Console shell. Account, integration and Vault shortcuts stay within the workspace.

### Fixed

- Migrated saved local menu links from `/admin` and `/admin/login` to their Console equivalents. Query parameters and fragments are preserved. External sites and historical revisions are unchanged.

## v0.2.1 — 2026-12-23

### Changed

- **One Console for all content**. Open `/console/library` for the 13 collections, site and mail settings, account and API keys. Payload forms, revisions and bulk actions live under `/console/records`. The dashboard uses the sign-in prism and ranks published articles and studies together. Vault import is available from the library and integrations.
- **Single-pane writing**. Edit bilingual Markdown in a TipTap document, switch to source or preview, navigate by outline and insert images, tables, links, diagrams and charts. Code blocks use a custom language picker with live highlighting. Console forms also use shared selectors and confirmation dialogs.
- **Deltropy homepage**. New Deltropy sites start with Minimal Tiles. The transparent header blends into the first card. Prism and CLI swap positions in the default grid. Studio shows revision matching, Prism a moving spectrum, Seed a layered access model and CLI a terminal session. Ocean Doorway remains available. The blank preset keeps its existing default.

### Added

- **Article graphics and code**. Highlight over 40 languages with common aliases, automatic detection and light/dark colors. Open Mermaid diagrams full screen to zoom, pan, reset or download SVG. Articles can reuse animated study tables and metric bars via fenced `metrics` JSON.
- **Product walkthroughs**. Explore DeltaPrism through ten light-mode English screenshots, scroll-driven chapters, enlarged views and a draggable homepage comparison. Studio explains retrieval as you scroll. CLI demonstrates revision search. Seed walks through scaffolding and workspace isolation, with copy and download actions for `AGENTS.md`.
- **Deltropy content**. Added a bilingual product retrospective covering v0.1.x through v0.2.x, linked from the Prism page, plus promotional artwork and a new README cover.

### Fixed

- Moved spectrum styles to CSS to avoid hydration mismatches. Reduced wave motion, kept Seed layers clear of the action buttons and aligned the terminal cursor with typed commands.
- Kept announcements clickable above tile links, removed a duplicate top-level heading in the library and moved article heading offsets to CSS to avoid changing markup during hydration.

### Upgrade

- **Retired UI routes**. Replace bookmarks and proxy rules for `/admin` and `/admin/login` with `/console` and `/console/login`. The old pages return 404. Existing `/api/admin/*` and `/api/admin-login` endpoints remain available.
- From v0.2.0, back up PostgreSQL and media, deploy the new image and restart the web service. No new SQL migration or reseed is required. Existing homepage selections are preserved. See [deployment instructions](deploy/README.md#v021).

## v0.2.0 — 2026-12-22

### Added

- **Modern Management Console (`/console`)**. Built a dedicated management workspace with Next.js App Router, Tailwind CSS v4, and Radix UI primitives while keeping the underlying Payload CMS engine fully intact at `/admin` (with bidirectional navigation between `/console` and `/admin`):
  - **Optical Prism Authentication (`/console/login`)**: Two-panel sign-in frame featuring an interactive high-DPI ASCII optical prism refraction canvas, 30-day stay-signed-in option, and integrated member self-registration tab when enabled.
  - **Floating Workspace Shell & `⌘K` Command Palette**: Collapsible rounded sidebar (state persisted in `localStorage`), 48px translucent topbar, light/dark OKLCH surface ladder, bilingual ZH/EN toggle, and full keyboard-navigable (`↑`/`↓`/`↵`) `⌘K` command palette.
  - **Dashboard & Content Modules**: Adaptive optical prism hero banner, `tabular-nums` KPI cards, article list with bulk publish/draft/delete, split-screen bilingual Markdown editor (`/console/posts/new` & `[id]`) with `⌘S` quick-save, live character/reading-time readout, series/scheduling/password controls, and Moments quick composer (`/console/moments`).
  - **Products, Media, Audience, Integrations & Settings**: Visual homepage style switcher & independent landing release manager (`/console/products`), drag-and-drop multi-file Media Library (`/console/media`), Audience & Team workspace with subscriber management, batch email delivery modal, member approval queue, and directory visibility toggles (`/console/audience`), Integrations & Operations hub with searchable 55-tool MCP Center, Webhooks, URL Redirects, JSON Backup/Restore, and Obsidian Vault export (`/console/integrations`), plus Site & Mail SMTP Settings with live test-email verification (`/console/settings`).
- **Editorial Reading Upgrades**:
  - **Reading Progress Bar**: Smooth top reading progress bar on `/news/[slug]`, `/experiments/[slug]`, and `/developers/[slug]`.
  - **Image & Mermaid Lightbox**: Click-to-zoom modal viewer with keyboard (`Escape` / `←` / `→`) navigation across article images and rendered Mermaid diagrams.
  - **Previous / Next Article Navigation & Copy Link**: Chronological adjacent post links and one-click share URL copying on article pages.
- **Moments Timeline (`/moments` & `/moments/rss.xml`)**: Short-form bilingual updates with tag filtering, pinned highlights, dedicated RSS feed, and 4 new MCP tools (`moments_list`, `moments_create`, `moments_update`, `moments_delete` — bringing the MCP server to **55 tools**).
- **Article Series (`/news/series/[slug]`)**: Group multi-part posts by `series` and `seriesOrder` with dedicated ordered series landing pages, archive badges, and in-article series navigation cards.
- **Password-Protected Posts**: Per-post password gate backed by `scrypt` salted hashes, `HttpOnly` signed unlock cookies bound to the current password hash, `POST /api/posts/unlock`, and automatic exclusion from public feeds, `/llms*.txt`, and search excerpts.
- **AI-Readable Knowledge Endpoints (`/llms.txt` & `/llms-full.txt`)**: Standards-aligned plain-text Markdown site index and full-text corpus for LLM crawlers and agent tools (respecting visibility, scheduling, and password protection).

### Changed

- **Default Admin Entry (`/console`)**: Frontend admin links (navigation, newsroom, DeltaPrism product page, and landing preview return bar) now point to `/console` by default, while `/admin` remains accessible for low-level CMS operations. `hideAdminEntry` hides both `/console` and `/admin` links, and redirect validation protects `/console`.
- **Subscription Preferences Modal**: Redesigned the homepage `SubscribeBand` with a balanced two-column layout; submitting a new email opens a post-submit preferences modal for topic/frequency/language customization while keeping duplicate submissions cleanly handled without reopening the modal.
- **Member Registration Location**: Moved member self-registration from the public `/organization/members` directory into `/console/login` and `/admin/login` so the public directory stays focused on team profiles.

### Upgrade from v0.1.9

Back up PostgreSQL and apply [`deploy/v020-editorial-features.sql`](deploy/v020-editorial-features.sql) before starting v0.2.0 (adds the `moments` tables and `series` / password-protection columns on `posts` and `_posts_v`). No reseed is required.

## v0.1.9 — 2026-12-21

### Added

- **Independent landing pages**. Build the [Argus pilot](landings/argus/README.md) with Vite and upload a versioned script and stylesheet. Administrators can preview drafts, publish immediately, schedule or cancel a release, roll back to an earlier build, and restore the CMS page. PostgreSQL stores the builds. The host supplies language, theme, navigation and custom sections, and falls back to the CMS if a bundle fails to load. External HTTPS pages use a sandboxed frame.
- **Product management**. Create, reorder, edit and remove products in Site Settings. Configure bilingual copy, links, reusable scenes, listing visibility and publication time. A scheduled edit keeps the previous public content available until the switch.
- **Homepage layouts**. Choose the original homepage or Minimal Tiles. Tiles follow the site’s light and dark themes with a full-width lead, paired desktop panels with a soft center blend, individual mobile rows and optional cover images. Enable the orange sans-serif “New” text per product on product cards. The Deltropy preset starts with Argus marked as new.
- **Agent publishing**. The CLI and six new MCP tools bring the total to 51. Use `products_get` and `products_apply` for revision-checked edits and dry runs. Use `landing_upload`, `landing_versions`, `landing_preview` and `landing_release` for code releases.
- **Email controls**. Subscribers can choose topics, featured articles only and language, and manage preferences from a signed email link. Administrators can compose messages for selected or all approved accounts or active subscribers, review recipients and track batch results.

### Changed and fixed

- **Article navigation**. Show the article skeleton while navigating from the homepage, newsroom, tags, archive, search, product pages, the graph and article links. Render the requested newsroom category on the server so that the lead link stays stable during hydration. Defer admin navigation requests until clicked. Reuse parsed link positions and fetch article data concurrently while resolving visibility on each request.
- **Argus**. Added a developer guide and completed navigation for upgraded sites, the organization page, search and sitemap. The bilingual scroll demo follows a question through a research map, platform scan, evidence review, source changes and local setup. It supports reduced motion.
- **Publication email**. Each immediate first publication now requires explicit opt-in in the editor or MCP, in addition to the site email switches. Draft saves and edits do not send updates. Scheduled posts do not trigger delayed email. The delivery hook reads saved translations in the publishing transaction and reports matching, acceptance and failures.
- **Backups**. Include subscriber topic and featured-only preferences in JSON exports and MCP lists. Discard one-time mail instructions on import. Independent build artifacts require a PostgreSQL backup.
- **Knowledge graph**. Render preset references without a database and exclude future posts from public graph and backlink results.
- **PWA service worker**. Skip service worker registration on local development and restrict `/_next/static/` cache-first storage to immutable production bundles to prevent stale dev chunks and hydration mismatches.

### Upgrade from v0.1.8

Back up PostgreSQL and apply [the five migrations in order](deploy/README.md#v019) before starting the new image. No reseed is required. Review the publication email change with editors. Only upload reviewed code, as preview and publication execute scripts on the site origin. Keep independent release artifacts in your database backups.

## v0.1.8 — 2026-12-21

### Added

- **Argus product showcase in the Deltropy preset**:
  - Added `/product/argus` with an orbital particle Hero canvas, interactive web-logo cursor sweep animation (`ArgusScanDemo`), Apple-style `240vh` sticky 3D particle scroll narrative (`ArgusScrollStage`), L0a–L3 routing ladder, 4-state raw-artifact provenance inspector, and quickstart commands.
  - Added bilingual Argus product announcement (`/news/introducing-argus`) and dual-loop architecture blog (`/news/argus-dual-loop`) with Mermaid flowcharts, GFM tables, KaTeX math, and bidirectional `[[wikilinks]]`.
  - Integrated Argus across the homepage product showcase, `/products` catalog, navigation, SEO metadata, sitemap, and static asset proxy.
- **Dynamic Open Graph share cards (`/api/og`)**: Added an `ImageResponse`-powered 1200×630 OG image generator wired into articles (`/news/[slug]`), experiment studies (`/experiments/[slug]`), and developer docs (`/developers/[slug]`).
- **Enhanced `⌘K` Command Search**: Added Knowledge Graph node indexing, category filter pills (`All`, `News`, `Products & Docs`, `Studies`, `Graph`, `Pages`), `<mark>` keyword highlighting, and keyboard shortcut hints.
- **Controlled `<head>` SEO verification & privacy analytics**: Added an `SEO & Analytics` tab in Site Settings supporting Google (`google-site-verification`) and Bing (`msvalidate.01`) verification tags plus HTTPS-validated Umami and Plausible scripts.
- **Optional cookie-free view counts**: Added `enableViewCounts` in Site Settings, read-only `views` counters on `Posts` and `Studies`, rate-limited `POST /api/views` (no cookies or third-party trackers), client `<ViewCounter>` beacon, and a **Top Content** ranking strip in the `/admin` dashboard.
- **One-click full-site backup restore (`POST /api/admin/import`)**: Added admin-only JSON backup validation and restoration (`skip` or `overwrite` conflict strategies, optional `SiteSettings` restore) with a **Restore Backup** modal directly beside Export Backup in `/admin`.

### Fixed

- **No-database `[[wikilinks]]` resolution**: Added `presetVaultBody()` so preset Markdown articles resolve `[[slug|label]]` links, outgoing links, and backlinks cleanly even when running without a live PostgreSQL connection, and fall back to preset cover art when no custom media cover is uploaded.
- **Turbopack dynamic filesystem tracing warning**: Added `/*turbopackIgnore: true*/` in `src/lib/vault/storage.ts` to eliminate the Next.js production build warning.

### Deployment

- Existing PostgreSQL databases upgrading from `v0.1.7` will add the new `views` column on `posts`/`studies` and the new `SEO & Analytics` columns on `site_settings`; back up the database before upgrading.

## v0.1.7 — 2026-12-20

### Added

- **Unified left reading sidebar across all article types**: Regular articles (`/news/[slug]`), developer docs (`/developers/*`), and experiment reports (`/experiments/[slug]`) now share the exact same left-aligned sticky `ArticleSidebar` (Author + live scroll-tracked Table of Contents). Experiment reports keep all interactive `<ParticleObject>` visuals, animated `<motion.div>` metric bars, and analysis tables intact.
- **Full CMS CRUD for Developer Docs & Experiment Studies**:
  - Added `section` (`general` / `developer`), `authors`, and `author` fields to `Pages` along with dynamic `/developers/[slug]` routing so custom developer guides can be created, edited, and deleted in `/admin/collections/pages` and automatically listed in the docs sidebar.
  - Added the `Studies` (`studies`) collection with drafts, authors, animated metric bars, analysis table JSON, and localized report HTML, wired into `/experiments`, `/experiments/[slug]`, `pnpm seed`, bulk actions, and MCP (`studies_list`, `studies_get`, `studies_create`, `studies_update`, `studies_delete`).
- **Archive timeline & Tag pages**: Added `/news/archive` (grouped by year/month with a tag cloud) and `/news/tag/[tag]` (clickable tags from articles and archive), both included in `/sitemap.xml`.
- **Scheduled post publishing**: Added `visiblePosts` filtering so published posts with a future `publishedAt` remain hidden from `/news`, feeds, sitemap, and public APIs until their scheduled time arrives.
- **URL Redirects management**: Added the `Redirects` (`redirects`) collection (`308`/`301`/`307`/`302` rules with path normalization, bulk toggle/delete, and MCP tools `redirects_list`/`redirects_create`/`redirects_delete`), automatically resolved on unmatched frontend routes while preserving true HTTP `404` for unknown paths.
- **Optional external comments**: Added a `Comments` tab in Site Settings supporting `Giscus`, `Waline`, and `Twikoo` on article pages (zero script overhead when disabled, synced with light/dark theme and locale).
- **Friend/Partner Links & One-click Site Backup Export**: Added the `Links` (`links`) collection (with bulk actions and MCP tools `links_list`/`links_create`/`links_delete`, bringing MCP to **45 tools**) and admin-only `GET /api/admin/export` downloadable JSON backup directly from the dashboard.

### Changed

- **Redesigned HTML email templates**: Refreshed welcome, new-post newsletter, and SMTP test emails with a clean borderless brand header, pill eyebrow badge, generous editorial spacing, rounded pill CTA button, compact inline link fallback, understated footer unsubscribe link, and refined light/dark color palettes.
- **Strict duplicate subscription prevention**: Normalized subscriber emails to lowercase on save (`Subscribers` `beforeValidate`), rejected already-active duplicate subscriptions with HTTP `409 Conflict` (`already_subscribed`), and updated `SubscribeBand` with a clear duplicate notice.
- **Restored original loading & skeleton style**: Removed the extra top progress bar (`NavProgress`) and restored the original `v0.1.5` `PageLoader` and `NewsSkeleton` styling while keeping `<Suspense>` streaming and parallel article queries.

### Fixed

- Fixed TOC sidebar overlap and visual glitches: prevented sticky sidebar bleed behind the fixed header when scrolling, stripped hidden `.katex-mathml` nodes to eliminate duplicated math text in TOC labels, constrained TOC depth to `h2`/`h3` with `line-clamp-2`, and added `overflow-x-clip` column isolation on `<article>`.

### Deployment

- Existing PostgreSQL databases upgrading from `v0.1.6` will create the new `studies`, `redirects`, and `links` tables and new `pages`/`site_settings` columns via Payload migrations or dev push; back up the database before upgrading.

## v0.1.6 — 2026-12-20

### Added

- **Frontend loading skeletons & instant navigation progress**: Added route-level `loading.tsx` skeletons across `(frontend)`, `/news`, `/news/[slug]`, `/experiments`, `/experiments/[slug]`, and `/p/[slug]`, a top navigation progress bar (`NavProgress`) triggered immediately on internal link clicks, and a skeleton fallback for the dynamically loaded Markdown article renderer.
- **Redesigned `/admin` workspace & interactive MCP Center**: Added a custom admin theme (`admin-theme.css`), redesigned the dashboard with live collection metrics (published/draft posts, members, subscribers, pending user approvals with highlight, active webhooks), grouped navigation cards covering all collections and globals (including Members, Email/SMTP, Webhooks, and public feeds), and an interactive MCP Center modal & sidebar trigger with one-click endpoint copy, Claude/Cursor/SSE/cURL config snippets, live JSON-RPC connection test, and categorized tool browser.
- **Admin UI i18n (Simplified Chinese & English)**: Configured `@payloadcms/translations` (`zh` and `en`, defaulting to `zh`) and localized all collections, globals, field labels, descriptions, login form, SMTP tools, media uploader, bulk actions bar, dashboard, and MCP Center.
- **Full-collection bulk management (Admin UI + REST API + MCP)**: Added `POST /api/admin/bulk` and an inline `BulkActions` toolbar across Posts, Pages, Media, Announcements, Members, Subscribers, Users, and Webhooks. Supports batch updating post authors (replace/add/remove members or set fallback byline), category, tags, featured flag, publish/draft status, bulk approving/rejecting users, bulk toggling announcements/subscribers/webhooks/members, and protected bulk deletion (automatically skipping preset pages and preventing bulk user deletion).
- **Expanded MCP server (9 → 34 tools)**: Added `site_stats`, `pages_*`, `announcements_*`, `members_list`/`members_update`, `users_list`/`users_approve`, `subscribers_list`/`subscribers_delete`, `media_list`/`media_delete`, `webhooks_*`, plus bulk tools `posts_bulk_update`, `posts_bulk_delete`, and `collection_bulk_action`.
- **PWA & mobile optimization**: Added dynamic Web App Manifest (`/manifest.webmanifest`), offline-safe Service Worker (`/sw.js`) for public pages/assets (bypassing `/api/*` and `/admin*`), `viewportFit: 'cover'` + light/dark `themeColor` metadata, safe-area inset support, mobile-friendly touch targets, and responsive admin tables/modals.
- **Reading & authoring polish**: Automatic CJK + Latin reading time estimation when saving posts without an explicit `readingMinutes`, and one-click copy buttons on Markdown fenced code blocks.
- **Admin header user avatar**: Added `AdminUserAvatar` wired to Payload's `admin.avatar` to display the current user's linked `members.avatar` photo in the top-right corner of `/admin`, with a clean initial badge fallback.

### Changed

- Parallelized `/news/[slug]` server queries (`articleMeta`, `articles`, `articleBody`, and `vaultBody`) to cut article navigation latency.
- Refined admin and Site Settings copy to be concise and user-oriented (including renaming「新闻独立为一级菜单」to「显示新闻」/ `Show News`).
- Updated Deltropy preset data: removed paper-writing sections from preset experiment reports and studies, unified DeltaRAG Studio's hosted URL to `https://studio.deltropy.com` (with automatic migration of legacy `https://app.deltarag.org` values on read), and unified all project GitHub links under `https://github.com/Deltropy/*`.

### Fixed

- Fixed the media library batch drag-and-drop uploader overflowing/misaligning by moving it from `beforeList` (outside Payload's `<Gutter>`) to `beforeListTable` and fixing container sizing and responsive layout.
- Fixed active/primary buttons in the Obsidian Vault modal becoming unreadable on hover due to a conflicting text color rule.
- Removed the unreachable hidden `vault-jobs` card from the admin dashboard (Git sync remains managed inside the Obsidian Vault modal).

### Deployment

- No database schema migration is required when upgrading from `v0.1.5`. Rebuild/pull the `v0.1.6` image and restart the web container.

## v0.1.5 — 2026-12-20

### Added

- Knowledge graph page at `/organization/graph` under the Organization menu. It visualizes published articles and the attachments they reference as an interactive force-directed canvas: pan, zoom and drag nodes, search titles/tags/filenames, filter by category, toggle attachments, expand to fullscreen, and open a side panel listing outgoing links, backlinks and referenced files. Selecting a node is kept in the URL as `?focus=<slug>` for sharing. Existing sites get the menu entry automatically; adding a hidden `/organization/graph` link in Site settings → Navigation hides it.
- Obsidian-style bidirectional links in published articles. `[[note]]`, relative Markdown links and `/news/...` links resolve to internal links, and article pages list outgoing links (`本文引用`) plus backlinks (`反向链接`) with a localized context snippet from the referencing paragraph or list item.
- Non-media files referenced in Markdown (`![[report.pdf]]`, `[[archive.zip]]`, `[manual](manual.txt)`, `![[data.csv]]` or direct `/api/media/file/...` links) render as file cards showing the file type, size, a preview button and a download button. The preview dialog displays PDFs inline, decodes UTF-8 text/CSV/JSON/XML/Markdown files, and falls back to a localized hint with the download button when a file is binary, too large, unsupported or fails to load.
- Deltropy preset articles now ship with connected bidirectional links: the five editorial articles include expanded Markdown sections and related reading, and every preset report (`Stage 0`, `Exp 01`–`Exp 10`) links to neighbouring reports and related editorial articles. `pnpm seed` upgrades untouched rich-text preset articles and baseline report Markdown to the linked version while keeping editor changes and drafts intact.
- `/changelog` product selector for DeltaRAG Studio, DeltaSeed and DeltaPrism release histories. Each product loads its own live GitHub changelog with a bundled snapshot fallback, and the selection is kept in `?product=`.
- Announcements can be dismissed with a close button. Dismissed announcement IDs are stored in browser localStorage and stay hidden on later visits; newly published announcements still appear.
- Email subscriptions take effect immediately: submitting an address sends a welcome email and no confirmation link is needed. Welcome and post-notification emails show the instance name, logo and public URL from Site settings, and include an unsubscribe button that stops future deliveries. Submitting an already-active address shows an "already subscribed" prompt and sends no duplicate email. The admin console lists every submitted address under 订阅列表.
- Member registration settings `注册需要邀请码` and `管理员审批注册请求` (Site settings → 成员, both off by default). The invite code accepts one or more codes separated by commas or newlines; approval keeps new accounts in `pending` state until an administrator sets `审批状态` to `已通过`. The two options can be enabled separately or together; pending accounts cannot sign in and get no public member profile until approved.
- Admin login page includes a `保持登录状态` checkbox that extends the session and login cookie to 30 days.
- Branded 404 page for unknown routes and missing articles, a runtime error boundary, a global error page and static 500/502/503/504 pages. The bundled Nginx server block intercepts gateway errors and serves those static pages.
- Obsidian Vault export now packages every post in the instance, including drafts and posts that were never imported from a vault. Posts without a vault path are exported to `Posts/<slug>.md`, rich-text bodies are converted to Markdown, and frontmatter carries `title`, `slug`, `lang`, `tags`, `aliases` and `description`. The admin vault dialog lets you choose the export language (简体中文 or English).
- Scheduled Obsidian Vault Git sync gained an `自动发布同步的文章` option (enabled by default for new jobs). When enabled, notes pushed to the repository are published directly instead of being saved as drafts, and unchanged draft posts get published on the next sync. Notes can declare `slug` in frontmatter or derive it from the filename, and posts without a vault path are linked to the imported note instead of being reported as conflicts.
- MCP server for administrators over Streamable HTTP (`POST /api/mcp`) and legacy SSE (`GET /api/mcp/sse` with messages posted to `/api/mcp/messages`). Requests authenticate with an administrator API key (`Authorization: Bearer <key>`, `X-API-Key`, or `users API-Key <key>`); keys are generated on the admin account page. Tools cover posts (list, get, create, update, delete with metadata, localized Markdown, translations and draft/publish status), site settings (read and top-level patch) and mail settings (read and update without exposing the stored credential). The admin dashboard shows the MCP endpoints and links to the account page.

### Changed

- Feed guide commands on `/developers/feeds` now default to the site's configured public URL (`publicUrl` in Site settings, falling back to `SITE_URL` / `NEXT_PUBLIC_SERVER_URL`) instead of `http://localhost:3000`. Existing seeded guides are updated at render time without editing saved content.
- Announcement banners no longer show the arrow icon next to notice titles; the close button remains.
- The media library accepts non-media files (Markdown, JSON, Office documents, archives, and other attachments) in addition to images, audio and video. The upload picker no longer filters by media type; Payload's built-in restrictions still reject executables, HTML and script files and sanitize SVG uploads.
- Backlink excerpts follow list items as well as paragraphs, so a link inside a related-reading list shows only that entry instead of the whole list.

### Fixed

- Media uploads failed with "There was a problem while uploading the file." when the media volume was owned by root, which happened on installations whose volume was created by an older image while the app runs as the unprivileged `nextjs` user. The container entrypoint now repairs `/app/media` ownership before dropping privileges, and the admin uploader reports storage permission and disk-space failures clearly.
- The Organization navigation panel no longer shows an empty "More" column when the admin entry is hidden and no secondary links remain.
- Unsubscribe links with a malformed subscriber ID return the branded 400 "invalid link" response instead of a server error.

### Deployment

- Existing databases must apply `deploy/registration-settings.sql`, `deploy/mcp-api-keys.sql` and `deploy/vault-autopublish.sql` before starting the new image. They add `users.approval_status` (default `approved`), the registration invite/approval site settings (defaults off), the `users` API key columns and `vault_jobs.auto_publish` (default false). Copy the updated `deploy/nginx/deltarag.org.conf` error-page directives to serve the static 500–504 pages when the upstream fails.
- The new image starts as root only to fix ownership of the mounted media volume and then runs the server as `nextjs` (uid 1001). Existing root-owned media volumes are repaired automatically on container start; no manual `chown` is required.
- Existing Deltropy installations can run `SITE_PRESET=deltropy pnpm seed` once from a development checkout after backing up the database to upgrade untouched preset articles and reports to the linked Markdown version; editor-modified posts and drafts are preserved. The Knowledge Graph entry appears automatically in the Organization menu for existing databases (hide it by adding a hidden `/organization/graph` link in Site settings → Navigation).

## v0.1.4 — 2026-12-19

### Added

- Deltropy preset pages: `pnpm seed` fills missing default site settings and creates the developer guides and organization page as editable pages (`deltropy-*`) in Payload. Preset pages keep their original routes (`/developers/*`, `/organization`); legacy `/p/deltropy-*` addresses redirect with HTTP 308. Unpublishing a preset page takes it offline, while its slug and deletion stay protected. Existing deployments without seeded pages keep serving the built-in guide content.
- Footer credit now shows the running release version (`Powered by DeltaPrism v0.1.4`), with `DeltaPrism v0.1.4` rendered as a blue link to the GitHub repository. Custom `powered` text in Site settings still renders as entered.
- Admin console task dashboard with quick links to site settings, pages, posts, media and announcements, plus the Obsidian Vault entry.
- Media library drag-and-drop and multi-file uploader with per-file retry; empty alt text defaults to the filename without its extension.
- Compact homepage announcement pill that refreshes every 30 seconds and on focus or visibility change, expanding to show long titles or multiple notices; `/api/home-notices` serves the current list.

### Changed

- Search, sitemap and page titles use the original route for seeded preset pages and skip duplicate navigation hits.
- Site settings in the Deltropy preset display missing defaults in the admin form without writing them until saved.
- Deltropy preset copy in languages other than English and Simplified Chinese falls back to the localized built-in hero text.
- First-account registration through the public member endpoint keeps the `member` role instead of being promoted to admin on a fresh database.
- Admin forms handle proxy and validation failures more clearly: SMTP test validates addresses, prevents duplicate sends and reports failures; Vault uploads and exports report size, login and network errors.

### Deployment

- No schema migration is required for this release. Set `DELTAPRISM_IMAGE=ghcr.io/deltropy/deltaprism:v0.1.4` and recreate the web container.
- Existing Deltropy installations can run `pnpm seed` once from a development checkout with `SITE_PRESET=deltropy` to create the editable preset pages and fill empty site settings; existing content is preserved.

## v0.1.3 — 2026-12-19

### Added

- DeltaPrism product page (`/product/deltaprism`) now shows the latest release notes, refreshed live from the repository `CHANGELOG.md` with a bundled offline snapshot.
- Optional `发件人名称` field in Mail settings. When set, subscription confirmations, post notifications and test messages show this display name alongside the sender address.
- Site setting `允许新成员注册` (Site settings → 成员, default off). When enabled, `/organization/members` shows a registration form that creates a `member` account and a linked member profile; when off, the registration endpoint returns 403.
- `member` role for backend accounts. Member accounts can sign in but cannot access `/admin` or staff collections and APIs.

### Changed

- Outgoing emails (subscription confirmation, published-article notifications and SMTP test messages) use a branded, responsive HTML template with light/dark styling while keeping a plain-text alternative.
- Member profiles now require a unique backend `users` account through the `account` relationship; one account can own at most one profile. Missing accounts and duplicate bindings are rejected, and deleting an account removes its member profile.
- Staff access checks now recognize only `admin` and `editor` accounts (plus the bootstrapped user `id=1`). Write access to collections, site settings, subscribers, media and Vault endpoints is explicitly limited to staff.

### Deployment

- Run `pnpm changelog:sync` before tagging a release so the bundled DeltaPrism changelog snapshot matches `CHANGELOG.md`.
- Existing v0.1.2 databases must apply `deploy/member-accounts.sql` and `deploy/sender-name.sql` after a backup and restore verification. The migration adds the `member` enum value, `members.account_id` (unique, not null, cascading FK), and `site_settings.allow_member_registration` (default false). It aborts when existing `members` rows lack an account link.

## v0.1.2 — 2026-12-19

### Added

- Display active, scheduled announcements on the homepage of both site presets.
- Send `post.published` and `announcement.published` events to enabled webhooks. Webhook URLs must be HTTPS, or HTTP on localhost. Scheduled announcements notify when they become visible.
- Publish `/sitemap.xml` and `/robots.txt`, and set metadataBase plus Open Graph tags from the configured public URL.
- Search products, developer guides, CMS pages, listed members and visible announcements. The blank preset also has site search.
- SMTP test send from Mail settings.
- Configurable public site URL for subscription emails and feeds.

### Changed

- Refresh the bundled DeltaRAG Studio changelog snapshot to v0.3.8 so RSS, search and the offline fallback match the live changelog page.
- Public reads of CMS pages return published records only. Public reads of members return listed profiles only. Webhook settings are admin-only.

### Fixed

- SMTP authorization-code input is writable again, and new credentials stay masked during entry.

### Deployment

- Existing v0.1.1 installations should back up the database, apply `deploy/public-url.sql` and `deploy/announcements-notified.sql`, then start the new image.
- Set the public URL in Site settings so feeds and mail links use the intended host.

## v0.1.1

### Added

- Animated route and CMS loading screens, with article-specific skeletons and reduced-motion support.
- Organization member directory, public member profiles, ordered multi-author attribution and a responsive article contents sidebar.
- Theme-aware light and dark favicons, configurable localized site titles, automatic page titles and a default SEO description for Deltropy.
- CMS option to hide administration links across the public site while preserving direct access to `/admin`.
- SMTP settings with encrypted credentials, confirmation emails, post-publication notifications, unsubscribe links and delivery feedback.
- Explicit `blank` and `deltropy` presets with isolated database schemas, upload directories and sessions.

### Changed

- Fresh installations default to an empty website. Deltropy content and product pages are opt-in.
- News is a top-level navigation item by default.
- RSS, Atom and JSON Feed share published content, configured site metadata and language-specific links.
- Simplified the Chinese subscription label to 信息推送.

### Deployment

- Existing Deltropy installations must set `SITE_PRESET=deltropy` and retain their existing PostgreSQL and media volumes, project name and Payload secret.
- Apply the additive SQL upgrades in `deploy/` for mail settings, members and administration entry visibility before starting the new service.

## v0.1.0 — 2026-12-18

First release of DeltaPrism, the Deltropy website and publishing platform.

- Rebuilt the legacy HTML site using Next.js, Payload CMS and PostgreSQL.
- Introduced the Deltropy identity, animated underwater homepage, scroll-driven door opening and refracted light, responsive navigation and shared theme/language selectors.
- Added individual landing pages for DeltaRAG Studio, DeltaRAG-CLI, DeltaPrism and DeltaSeed, developer guides, animated organization page and newsroom.
- Restored research reports, multilingual editorial content, generated article covers, search and RSS/Atom/JSON feeds.
- Added Markdown, math, Mermaid and Obsidian links, embedded media and attachments.
- Added CMS configuration for branding, navigation, content, products and footer.
- Added vault folder/ZIP/Git import, preview, export, incremental updates, private GitHub/GitLab authentication, scheduled synchronization and manual conflict resolution.
- Fixed hydration errors and WebKit light compositing artifacts.
- Added Docker Compose hosting, browser/unit checks and multi-architecture GHCR release images.

DeltaRAG Studio maintains its own release history at /changelog.
