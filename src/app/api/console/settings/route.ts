import { demo } from '@/lib/preset'
import { appearanceSchema } from '@/lib/appearance'
import { audited } from '@/lib/security/request'
import { requireConsoleApi, noStoreJson } from '@/lib/console-auth'

const SITE_FIELDS = [
  'organization',
  'publicUrl',
  'title',
  'titleZh',
  'description',
  'lightAccent',
  'darkAccent',
  'homeStyle', 'appearance',
  'headline',
  'headlineZh',
  'tagline',
  'taglineZh',
  'mission',
  'missionZh',
  'postCount',
  'showNews',
  'showProducts',
  'showResearch',
  'showSubscribe',
  'hideAdminEntry',
  'newsroom',
  'allowMemberRegistration',
  'requireRegistrationInvite',
  'registrationInviteCode',
  'requireRegistrationApproval',
  'commentsProvider',
  'giscusRepo',
  'giscusRepoId',
  'giscusCategory',
  'giscusCategoryId',
  'walineServerUrl',
  'twikooEnvId',
  'enableViewCounts',
  'googleVerification',
  'bingVerification',
  'analyticsProvider',
  'analyticsScriptUrl',
  'analyticsWebsiteId',
  'email',
  'repository',
  'footer',
  'footerZh',
  'copyright',
  'powered',
  'showFooterNav',
] as const

const ADMIN_ONLY_SITE_FIELDS = new Set<string>(['publicUrl'])

export async function GET(request: Request) {
  const auth = await requireConsoleApi(request)
  if (!auth.ok) return auth.response

  const [site, mail] = await Promise.all([
    auth.payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true }),
    auth.isAdmin
      ? auth.payload.findGlobal({ slug: 'mail-settings', depth: 0, overrideAccess: true })
      : Promise.resolve(null),
  ])

  const safeSite: Record<string, unknown> = {}
  for (const key of SITE_FIELDS) {
    safeSite[key] = (site as unknown as Record<string, unknown>)[key]
  }

  const safeMail = mail
    ? {
        enabled: Boolean(mail.enabled),
        host: mail.host || '',
        port: mail.port ?? 587,
        secure: Boolean(mail.secure),
        username: mail.username || '',
        sender: mail.sender || '',
        senderName: mail.senderName || '',
        notify: mail.notify !== false,
        hasCredential: Boolean((mail as unknown as { credential?: string }).credential),
      }
    : null

  return noStoreJson({ preset:demo, isAdmin: auth.isAdmin, site: safeSite, mail: safeMail })
}

async function handlePATCH(request: Request) {
  const auth = await requireConsoleApi(request)
  if (!auth.ok) return auth.response

  const body = (await request.json().catch(() => null)) as {
    site?: Record<string, unknown>
    mail?: Record<string, unknown>
  } | null
  if (!body) return noStoreJson({ error: 'Invalid JSON body' }, 400)

  try {
    if (body.site && typeof body.site === 'object') {
      if(body.site.appearance!=null && !appearanceSchema.safeParse(body.site.appearance).success)
        return noStoreJson({ error:'Invalid site appearance' },400)
      const patch: Record<string, unknown> = {}
      for (const key of SITE_FIELDS) {
        if (key in body.site) {
          if (ADMIN_ONLY_SITE_FIELDS.has(key) && !auth.isAdmin) continue
          patch[key] = body.site[key]
        }
      }
      if (Object.keys(patch).length) {
        await auth.payload.updateGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true, data: patch as never })
      }
    }

    if (body.mail && typeof body.mail === 'object') {
      if (!auth.isAdmin) return noStoreJson({ error: 'Admin only for mail settings' }, 403)
      const mailPatch: Record<string, unknown> = {}
      for (const key of ['enabled', 'host', 'port', 'secure', 'username', 'password', 'sender', 'senderName', 'notify']) {
        if (key in body.mail) {
          if (key === 'password' && !body.mail.password) continue
          mailPatch[key] = body.mail[key]
        }
      }
      if (Object.keys(mailPatch).length) {
        await auth.payload.updateGlobal({ slug: 'mail-settings', depth: 0, overrideAccess: true, data: mailPatch as never })
      }
    }

    return noStoreJson({ ok: true })
  } catch (err) {
    return noStoreJson({ error: err instanceof Error ? err.message : 'Save failed' }, 400)
  }
}

export const PATCH=audited('settings',handlePATCH)
