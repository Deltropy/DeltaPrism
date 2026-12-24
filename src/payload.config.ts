import { auditForms } from './lib/security/hooks'
import { Security } from './collections/Security'
import { mediaStorage } from './lib/media/storage'
import { Newsletters } from './collections/Newsletters'
import { WebhookDeliveries } from './collections/WebhookDeliveries'
import { LandingReleases } from './collections/LandingReleases'
import { Moments } from './collections/Moments'
import { demo } from './lib/preset'
import { Members } from './collections/Members'
import { MailSettings } from './collections/MailSettings'
import { VaultJobs } from './collections/VaultJobs'
import { SiteSettings } from './collections/SiteSettings'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildConfig } from 'payload'
import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { en } from '@payloadcms/translations/languages/en'
import { zh } from '@payloadcms/translations/languages/zh'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Posts } from './collections/Posts'
import { Pages } from './collections/Pages'
import { Announcements } from './collections/Announcements'
import { Subscribers } from './collections/Subscribers'
import { Webhooks } from './collections/Webhooks'
import { Redirects } from './collections/Redirects'
import { Studies } from './collections/Studies'
import { Links } from './collections/Links'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  plugins: [mediaStorage,auditForms],
  cookiePrefix: demo ? 'payload' : 'prism',
  routes: { admin: '/console/fields' },
  admin: {
    user: Users.slug,
    components: { Nav: '/components/console/fields/no-nav#NoNav' },
    importMap: {
      baseDir: path.resolve(dirname),
      importMapFile: path.resolve(dirname, 'app/(payload)/console/fields/importMap.js'),
    },
    meta: {
      titleSuffix: ' — DeltaPrism',
    },
  },
  globals: [SiteSettings, MailSettings],
  collections: [Users, Members, VaultJobs, Media, Posts, Pages, Studies, Moments, Announcements, Subscribers, Webhooks, WebhookDeliveries, ...Newsletters, ...Security, Redirects, Links, LandingReleases],
  editor: lexicalEditor(),
  i18n: {
    supportedLanguages: { zh, en },
    fallbackLanguage: 'zh',
  },
  localization: {
    locales: [
      { label: 'English', code: 'en' },
      { label: '简体中文', code: 'zh-CN' },
      { label: '繁體中文', code: 'zh-TW' },
      { label: '日本語', code: 'ja' },
      { label: 'Deutsch', code: 'de' },
      { label: 'Français', code: 'fr' },
      { label: 'Español', code: 'es' },
    ],
    defaultLocale: 'en',
    fallback: true,
  },
  secret: (demo ? '' : 'prism:') + (process.env.PAYLOAD_SECRET || 'deltaprism-dev-secret-replace-in-production'),
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: postgresAdapter({
    schemaName: demo ? undefined : 'prism',
    pool: {
      connectionString: process.env.DATABASE_URL || '',
    },
    push: process.env.NODE_ENV !== 'production',
  }),
  sharp,
})
