<div align="center">

<img src="docs/assets/cover.png" alt="DeltaPrism Cover" width="100%" />

<h1>DeltaPrism</h1>

<p><strong>Self-hosted editorial website, blog, developer documentation, and research publishing platform.</strong></p>

<p>
  <strong>English</strong> · <a href="README.zh-CN.md">简体中文</a>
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

## Overview

**DeltaPrism** is a modern, self-hosted web and editorial publishing platform built with Next.js 16, Payload CMS 3, and PostgreSQL 16. It powers [deltarag.org](https://deltarag.org) and [deltropy.com](https://deltropy.com), and ships with a clean **blank preset** by default so any team or individual can deploy their own publication in minutes.

### What's new in v0.2.2

**Back up PostgreSQL and media before upgrading.** From v0.2.0 or v0.2.1, stop the web service and run the [five SQL scripts](deploy/README.md#v022-upgrade) in order before starting the new image. Keep the existing `PAYLOAD_SECRET`. From v0.1.9, apply the [editorial migration](deploy/v020-editorial-features.sql) first. New sites can follow the setup instructions below.

- **Writing and publishing**. Articles and moments share the single-pane visual editor. Follow wiki links and backlinks while writing, then set authors, cover, aliases and reading time. Manage up to 100 records at once in `/console/library`. Full forms and revisions now live under `/console/fields`.
- **Delivery**. Arrange up to 30 articles at `/console/newsletter`, preview by subscriber group, resume delivery and handle bounces. In Integrations, filter Webhook attempts, inspect responses and replay failed events.
- **[Media library](deploy/README.md#media-library-and-storage)**. Move files in batches and check references before cleanup. New supported uploads get WebP and AVIF variants. Keep local storage or configure S3 or Cloudflare R2.
- **[Account security](deploy/README.md#account-security)**. Administrators can enroll an authenticator at `/console/security`, save single-use recovery codes, manage expiring read-only or read/write PATs and search audit events. Existing API keys continue to work.
- **Appearance**. Preview fonts and light and dark accents at `/console/settings`, choose header and footer styles and arrange each homepage layout separately. The upgrade also repairs saved links to the old admin interface.

![DeltaPrism single-pane article editor](public/promo/deltaprism/ui/editor.webp)

### Key Features

- **Unified Reading Experience** — Articles (`/news/[slug]`), developer guides (`/developers/[slug]`), and interactive research studies (`/experiments/[slug]`) share a consistent left sidebar (author attribution + live table of contents), automatic reading-time estimation, KaTeX math, Mermaid diagrams, and one-click code copy.
- **Full Content CRUD & Organization** — Manage Posts, Pages (General & Developer Docs), Studies, Announcements, Members, Links, Media, Subscribers, Webhooks, and 301/308 Redirects from `/console`. Supports scheduled publishing, `/news/archive` timelines, `/news/tag/[tag]` indices, and optional external comments (`Giscus` / `Waline` / `Twikoo`).
- **Obsidian Vault & Knowledge Graph** — Sync Markdown notes from local folders, ZIP archives, or public/private GitHub & GitLab repositories (manual or scheduled). Supports `[[wikilinks]]`, block/heading embeds, context-rich backlinks, file preview cards (PDF / UTF-8 text), full Vault export, and an interactive force-directed Knowledge Graph (`/organization/graph`).
- **Bilingual Admin Console, Backup & Bulk Management** — Simplified Chinese and English `/console` interface with live dashboard metrics, Top Content ranking, drag-and-drop multi-file uploads, one-click full-site JSON backup export & restore (`/api/admin/export`, `/api/admin/import`), linked member avatars, PWA support, and cross-collection bulk actions (`POST /api/admin/bulk`).
- **SEO, Dynamic OG Cards & Enhanced `⌘K` Search** — Built-in 1200×630 dynamic Open Graph image generator (`/api/og`), Google/Bing verification tags, optional Umami/Plausible privacy scripts, optional cookie-free view counts (`/api/views`), and unified `⌘K` search with category filters, keyword highlighting, and Knowledge Graph results.
- **Native MCP Server (55 Tools)** — Built-in Model Context Protocol endpoints (Streamable HTTP `/api/mcp` & SSE `/api/mcp/sse`) secured with admin API keys, plus a searchable **MCP Center** inside `/console/integrations`.
- **Feeds, Subscriptions & Branded Emails** — Built-in `/rss.xml`, `/atom.xml`, `/feed.json`, `/sitemap.xml`, and `/robots.txt`. SMTP subscription delivery with duplicate-email protection, light/dark-mode HTML email templates, and one-click unsubscribe.
- **7-Language Frontend & Light/Dark Themes** — Interface copy in English, Simplified Chinese, Traditional Chinese, Japanese, German, French, and Spanish, with theme-aware favicons and brand presets.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework** | Next.js 16 (App Router, React 19, `output: "standalone"`) |
| **CMS & Database** | Payload CMS 3 (`@payloadcms/db-postgres`, Lexical Rich Text) + PostgreSQL 16 |
| **Styling & Motion** | Tailwind CSS v4, Motion, GSAP, Lenis, Lucide Icons |
| **Markdown & Docs** | Unified / Remark / Rehype, KaTeX, Mermaid, Obsidian Wikilinks |
| **AI & Automation** | `@modelcontextprotocol/sdk` (55 tools), `/llms.txt`, Nodemailer, Webhooks |
| **Deployment & Testing** | Docker Compose (`amd64` / `arm64`), Vitest, Playwright |

---

## Quick Start

### Local Development

Requires **Node.js 22+** and **pnpm 12+**.

```bash
pnpm install
cp .env.example .env
# Set DATABASE_URL, POSTGRES_PASSWORD, and a strong random PAYLOAD_SECRET

docker compose up -d --wait postgres
pnpm seed        # Optional: seeds Deltropy content when SITE_PRESET=deltropy
pnpm dev
```

Open `http://localhost:3000` for the site and `http://localhost:3000/console` to create the initial admin account.

```bash
pnpm typecheck   # Run TypeScript checks (tsc --noEmit)
pnpm test        # Run Vitest unit & integration tests
pnpm build       # Production build (no live database required)
```

### Docker Compose (Self-Hosting)

```bash
# After configuring .env on a fresh host
docker compose up -d --wait postgres
docker compose run --rm --build init
docker compose up -d --build web
```

Prebuilt multi-arch images (`linux/amd64`, `linux/arm64`) are published to `ghcr.io/deltropy/deltaprism`:

```bash
# Set DELTAPRISM_IMAGE=ghcr.io/deltropy/deltaprism:v0.2.2 in .env
docker compose pull web
docker compose up -d --no-build web
```

> [!NOTE]
> By default, `web` listens on `127.0.0.1:3000` and PostgreSQL binds to `127.0.0.1:5432`. Uploaded files persist in the `deltaprism_media` volume. Always configure strong `PAYLOAD_SECRET` and `POSTGRES_PASSWORD` values and preserve them across upgrades.

---

## Site Presets

DeltaPrism supports two isolated presets via `SITE_PRESET`:

- **`blank` (default)** — Starts with an empty schema (`prism` PostgreSQL schema, `media/prism` directory). Create your first admin at `/console`, configure brand details in Site Settings, and publish posts or custom pages (`/p/<slug>`).
- **`deltropy`** — Enables Deltropy product pages, interactive research studies, and editable preset pages (`deltropy-*`). Running `pnpm seed` or the `init` container fills missing defaults and preset articles without overwriting edited content. Uses PostgreSQL `public` schema and `media` directory.

---

## Routes Overview

| Path | Description |
| --- | --- |
| `/` | Minimal Tiles or Classic homepage with editorial briefing |
| `/news` | Published articles with search, categories, and pagination |
| `/news/archive` | Chronological year/month article archive |
| `/news/tag/[tag]` | Tag aggregation view |
| `/developers/[slug]` | Developer guides (`Pages` in the Developer Docs section) |
| `/experiments` | Research studies archive (Stage 0 – Exp 10, CMS-editable via `Studies`) |
| `/organization/members` | Public team & author directory (optional invite/approval registration) |
| `/organization/graph` | Interactive force-directed Knowledge Graph of articles & attachments |
| `/products`, `/changelog` | Product index and live GitHub changelog viewer with offline snapshots |
| `/p/[slug]` | Custom CMS pages |
| `/rss.xml`, `/atom.xml`, `/feed.json` | Syndication feeds (English default; append `?lang=zh` for Chinese) |
| `/console`, `/console/login` | Workspace and sign-in |
| `/console/library`, `/console/fields` | Content lists, bulk actions, full forms and revisions |
| `/console/newsletter`, `/console/integrations` | Newsletter and Webhook delivery history, MCP setup |
| `/console/media`, `/console/settings` | Media management, site appearance and mail settings |
| `/console/security` | Two-factor authentication, personal access tokens and audit events |

---

## Key Capabilities

### Markdown, Wikilinks & Obsidian Vault

Posts support full Markdown (GFM tables, task lists, syntax-highlighted code blocks with copy button, KaTeX math, and Mermaid diagrams) alongside Lexical rich text:

- **Obsidian Wikilinks**: `[[Note]]`, `[[Note|Label]]`, `[[Note#Heading]]`, `[[Note#^block]]`, and `![[Note#Section]]` excerpt cards.
- **Attachments & Previews**: Embedded media (`![[image.png|480]]`, video, audio) and previewable file cards for PDF, TXT, Markdown, CSV, JSON, XML, and archives.
- **Vault Sync**: Import from local directories (`VAULT_DIR="/path/to/vault" pnpm vault`), ZIP files, or public/private GitHub & GitLab repositories with diff/conflict resolution, scheduled sync (encrypted tokens via `PAYLOAD_SECRET`), optional auto-publish, and full Vault ZIP export.

### MCP Server

Build and publish animated product pages independently with the [Argus pilot](landings/argus/README.md) and four landing release tools.

Manage one landing page at a time with `pnpm landing`, `products_get` and `products_apply`. See [remote editing, homepage layouts and scheduling](deploy/README.md).

Manage your entire DeltaPrism instance from AI clients such as Claude Desktop or Cursor:

- **Streamable HTTP**: `https://<your-domain>/api/mcp`
- **SSE**: `https://<your-domain>/api/mcp/sse` (messages posted to `/api/mcp/messages`)
- **Authentication**. Create a separate PAT for each client in `/console/security`. Send `Authorization: Bearer <PAT>`. Read-only tokens expose selected queries. Write tokens allow administrative operations. Use the same token for SSE messages and the initial connection. Legacy API keys remain valid.
- **55 Built-in Tools**: Full CRUD and bulk actions across `posts`, `moments`, `pages`, `studies`, `announcements`, `members`, `users`, `subscribers`, `links`, `media`, `webhooks`, `redirects`, `site_settings`, `mail_settings`, plus `site_stats`. Open `/console/integrations` to copy ready-to-use client configs and test connectivity.

### Email, Subscriptions & Access Control

- **Subscriptions**: Configure SMTP (465 TLS / 587 STARTTLS) in `Console → Settings`. Duplicate emails are rejected cleanly (`409 Conflict`). Welcome, new-post, and test emails render responsive light/dark HTML templates with plain-text fallbacks and one-click unsubscribe.
- **Members & Auth**: 1:1 binding between `Members` and `Users`. Optional member sign-up on `/console/login` with invite codes and admin approval. 30-day "Keep me signed in" support on `/console`.
- **Backup & Redirects**: Export a full-site JSON backup from the `/console` dashboard (`GET /api/admin/export`), and manage 301/302/307/308 redirect rules in `Admin → Redirects`.

---

## Documentation & Upgrades

- [Self-Hosting Guide](docs/self-hosting.md) — Production setup, environment variables, and verification checks
- [Deployment & SQL Migrations](deploy/README.md) — Incremental SQL upgrade scripts (`deploy/*.sql`) and Nginx error page setup
- [Theme & Brand Presets](docs/themes.md) — Customizing colors, fonts, logos, and icons
- [Roadmap](ROADMAP.md) — Completed milestones and upcoming plans (`v0.2.2` / `v0.4.0`)
- [Changelog](CHANGELOG.md) — Full version history (`pnpm changelog:sync` syncs snapshots before tagging)
- [Contributing](CONTRIBUTING.md) — Development workflow and PR guidelines

> [!IMPORTANT]
> Always back up your PostgreSQL database and `deltaprism_media` volume and validate schema migrations on a staging copy before upgrading an existing production instance.

---

## License

Released under the [MIT License](LICENSE).
