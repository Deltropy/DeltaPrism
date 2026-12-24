import { brand as siteBrand } from '../config/brand'

export interface EmailBrand {
  name: string
  url: string
  host: string
  logo: string
  accent: string
  darkAccent: string
  font: string
}

export interface EmailAction {
  label: string
  url: string
}

export interface EmailOptions {
  locale: 'zh' | 'en'
  preheader: string
  eyebrow: string
  title: string
  paragraphs: string[]
  stories?: Array<{ title:string; excerpt:string; url:string }>
  action?: EmailAction
  linkHint?: string
  footnote?: string
  reason: string
  preferencesUrl?: string
  unsubscribe?: EmailAction
}

export interface RenderedEmail {
  subject: string
  html: string
  text: string
}

interface BrandSettings {
  organization?: string | null
  title?: string | null
  logo?: string | null
  icon?: string | null
  lightAccent?: string | null
  darkAccent?: string | null
}

const HEX = /^#[0-9a-f]{6}$/i
const text = (value: string | null | undefined) => (typeof value === 'string' ? value.trim() : '')

function absoluteAsset(value: string | null | undefined, baseUrl: string, fallback: string) {
  const root = baseUrl.endsWith('/') ? baseUrl : baseUrl + '/'
  try {
    const resolved = new URL(text(value) || fallback, root)
    if (resolved.protocol === 'http:' || resolved.protocol === 'https:') return resolved.href
  } catch {}
  try {
    return new URL(fallback, root).href
  } catch {
    return fallback
  }
}

export function emailBrand(settings: BrandSettings | null | undefined, baseUrl: string): EmailBrand {
  const name = text(settings?.organization) || text(settings?.title) || siteBrand.name
  const url = baseUrl.replace(/\/+$/, '')
  let host = url.replace(/^https?:\/\//i, '')
  try {
    host = new URL(url).host
  } catch {}
  return {
    name,
    url,
    host,
    logo: absoluteAsset(settings?.logo || settings?.icon, url, siteBrand.logo),
    accent: HEX.test(settings?.lightAccent ?? '') ? settings!.lightAccent! : siteBrand.light.accent,
    darkAccent: HEX.test(settings?.darkAccent ?? '') ? settings!.darkAccent! : siteBrand.dark.accent,
    font: siteBrand.font.replace(/"/g, "'"),
  }
}

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function multiline(value: string) {
  return escapeHtml(value).replace(/\r?\n/g, '<br />')
}

/** Pick dark or white button text based on the accent's relative luminance. */
export function readableOn(hex: string) {
  const match = /^#([0-9a-f]{6})$/i.exec(hex)
  if (!match) return '#ffffff'
  const channels = [0, 2, 4].map(index => {
    const value = parseInt(match[1].slice(index, index + 2), 16) / 255
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
  })
  const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]
  return luminance > 0.18 ? '#101828' : '#ffffff'
}

export function renderEmail(brand: EmailBrand, options: EmailOptions): { html: string; text: string } {
  const lang = options.locale === 'zh' ? 'zh-CN' : 'en'
  const buttonText = readableOn(brand.accent)
  const paragraphs = options.paragraphs.filter(item => item.trim())
  const action = options.action
  const unsubscribe = options.unsubscribe

  const lines = [brand.name, '', options.title, '']
  for (const paragraph of paragraphs) lines.push(paragraph, '')
  for (const story of options.stories || []) lines.push(story.title,story.excerpt,story.url,'')
  if (action) lines.push(`${action.label}: ${action.url}`, '')
  if (options.footnote) lines.push(options.footnote, '')
  lines.push('—', options.reason)
  const manage = options.locale === 'zh' ? '管理订阅偏好' : 'Manage preferences'
  if (options.preferencesUrl) lines.push(manage + ': ' + options.preferencesUrl)
  if (unsubscribe) lines.push(`${unsubscribe.label}: ${unsubscribe.url}`)
  lines.push(`${brand.name} · ${brand.url}`)
  const plain = lines.join('\n').replace(/\n{3,}/g, '\n\n').trim()

  const paragraphHtml = paragraphs
    .map(
      paragraph =>
        `<p class="email-text" style="margin:0 0 16px;font-family:${brand.font};font-size:15.5px;line-height:1.78;color:#334155;">${multiline(paragraph)}</p>`,
    )
    .join('')

  const actionHtml = action
    ? `<table role="presentation" class="email-button" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 16px;border-collapse:separate;">
            <tr>
              <td align="center" bgcolor="${brand.accent}" class="email-button-cell" style="border-radius:999px;background-color:${brand.accent};">
                <a href="${escapeHtml(action.url)}" target="_blank" rel="noopener" style="display:inline-block;padding:12px 28px;font-family:${brand.font};font-size:14.5px;font-weight:600;line-height:1.3;color:${buttonText};text-decoration:none;border-radius:999px;letter-spacing:.01em;">${escapeHtml(action.label)}</a>
              </td>
            </tr>
          </table>`
    : ''

  const fallbackHtml = action
    ? `<p class="email-muted" style="margin:0 0 8px;font-family:${brand.font};font-size:12px;line-height:1.65;color:#64748b;word-break:break-all;">
            ${options.linkHint ? `${escapeHtml(options.linkHint)} ` : ''}<a href="${escapeHtml(action.url)}" target="_blank" rel="noopener" class="email-inline-link" style="color:${brand.accent};text-decoration:underline;">${escapeHtml(action.url)}</a>
          </p>`
    : ''

  const footnoteHtml = options.footnote
    ? `<p class="email-muted" style="margin:20px 0 0;padding-top:16px;border-top:1px solid #f1f5f9;font-family:${brand.font};font-size:13px;line-height:1.65;color:#64748b;">${multiline(options.footnote)}</p>`
    : ''

  const preferencesHtml = options.preferencesUrl
    ? ` &nbsp;·&nbsp; <a href="${escapeHtml(options.preferencesUrl)}" style="color:#64748b;text-decoration:underline;">${manage}</a>` : ''
  const unsubscribeFooterHtml = unsubscribe
    ? ` &nbsp;·&nbsp; <a href="${escapeHtml(unsubscribe.url)}" target="_blank" rel="noopener" class="email-unsubscribe-link" style="color:#64748b;text-decoration:underline;">${escapeHtml(unsubscribe.label)}</a>`
    : ''

  const html = `<!DOCTYPE html>
<html lang="${lang}" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="x-apple-disable-message-reformatting" />
  <meta name="color-scheme" content="light dark" />
  <meta name="supported-color-schemes" content="light dark" />
  <title>${escapeHtml(options.title)}</title>
  <style>
    @media (prefers-color-scheme: dark) {
      .email-body { background-color:#090b10 !important; }
      .email-card { background-color:#12151e !important; border-color:#222836 !important; }
      .email-divider { border-color:#222836 !important; }
      .email-heading { color:#f8fafc !important; }
      .email-text { color:#cbd5e1 !important; }
      .email-muted { color:#94a3b8 !important; border-color:#222836 !important; }
      .email-brand { color:#f8fafc !important; }
      .email-host, .email-host a { color:#64748b !important; }
      .email-eyebrow-pill { background-color:#1e293b !important; color:${brand.darkAccent} !important; }
      .email-inline-link { color:${brand.darkAccent} !important; }
      .email-footer, .email-footer a, .email-unsubscribe-link { color:#94a3b8 !important; }
    }
    @media only screen and (max-width: 620px) {
      .email-wrap { padding:20px 12px !important; }
      .email-card { border-radius:14px !important; }
      .email-px { padding-left:24px !important; padding-right:24px !important; }
      .email-title { font-size:22px !important; }
      .email-button, .email-button-cell { width:100% !important; }
      .email-button a { display:block !important; padding-left:16px !important; padding-right:16px !important; text-align:center !important; }
    }
  </style>
</head>
<body class="email-body" style="margin:0;padding:0;background-color:#f6f7f9;-webkit-text-size-adjust:100%;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all;">${escapeHtml(options.preheader)}&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="email-body" style="background-color:#f6f7f9;">
    <tr>
      <td class="email-wrap" align="center" style="padding:40px 16px;">
        <table role="presentation" class="email-card" width="580" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:580px;background-color:#ffffff;border:1px solid #e5e7eb;border-radius:18px;border-collapse:separate;overflow:hidden;">
          <tr>
            <td class="email-px email-divider" style="padding:26px 40px 20px;border-bottom:1px solid #f1f5f9;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td style="vertical-align:middle;">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:collapse;">
                      <tr>
                        <td style="vertical-align:middle;padding-right:10px;">
                          <img src="${escapeHtml(brand.logo)}" alt="${escapeHtml(brand.name)}" height="24" class="email-logo" style="display:block;height:24px;width:auto;max-width:140px;border:0;outline:none;text-decoration:none;" />
                        </td>
                        <td class="email-brand" style="vertical-align:middle;font-family:${brand.font};font-size:15px;font-weight:600;color:#0f172a;letter-spacing:-.01em;">${escapeHtml(brand.name)}</td>
                      </tr>
                    </table>
                  </td>
                  <td class="email-host" align="right" style="vertical-align:middle;font-family:${brand.font};font-size:12px;color:#94a3b8;">
                    <a href="${escapeHtml(brand.url)}" class="email-host-link" target="_blank" rel="noopener" style="color:#94a3b8;text-decoration:none;">${escapeHtml(brand.host)}</a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td class="email-px" style="padding:32px 40px 38px;">
              <p style="margin:0 0 14px;">
                <span class="email-eyebrow-pill" style="display:inline-block;padding:4px 10px;border-radius:999px;background-color:#f1f5f9;font-family:${brand.font};font-size:11px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;color:${brand.accent};">${escapeHtml(options.eyebrow)}</span>
              </p>
              <h1 class="email-heading email-title" style="margin:0 0 18px;font-family:${brand.font};font-size:26px;line-height:1.3;font-weight:600;color:#0f172a;letter-spacing:-.02em;">${escapeHtml(options.title)}</h1>
              ${paragraphHtml}
              ${(options.stories || []).map(story=>`<div style="padding:18px 0;border-top:1px solid #d6dae2">
                <a href="${escapeHtml(story.url)}" style="font-size:18px;font-weight:600;color:${brand.accent}">${escapeHtml(story.title)}</a>
                <p class="email-text" style="font-size:15px;line-height:1.6">${multiline(story.excerpt)}</p>
              </div>`).join('')}
              ${actionHtml}
              ${fallbackHtml}
              ${footnoteHtml}
            </td>
          </tr>
        </table>
        <table role="presentation" width="580" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:580px;">
          <tr>
            <td class="email-footer" style="padding:20px 16px 0;text-align:center;font-family:${brand.font};font-size:12px;line-height:1.75;color:#64748b;">
              <p style="margin:0 0 6px;">${escapeHtml(options.reason)}</p>
              <p style="margin:0;">
                <a href="${escapeHtml(brand.url)}" class="email-footer-link" target="_blank" rel="noopener" style="color:#475569;text-decoration:none;font-weight:500;">${escapeHtml(brand.name)}</a>
                &nbsp;·&nbsp;
                <a href="${escapeHtml(brand.url)}" target="_blank" rel="noopener" style="color:#64748b;text-decoration:underline;">${escapeHtml(brand.url)}</a>${preferencesHtml}${unsubscribeFooterHtml}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`

  return { html, text: plain }
}

export function welcomeSubscriptionEmail(
  brand: EmailBrand,
  input: {
    locale: 'zh' | 'en'
    url: string
    preferencesUrl?: string
    unsubscribeLabel: string
    unsubscribeUrl: string
  },
): RenderedEmail {
  const zh = input.locale === 'zh'
  return {
    subject: zh ? `订阅成功 · ${brand.name}` : `You're subscribed to ${brand.name}`,
    ...renderEmail(brand, {
      locale: input.locale,
      preheader: zh ? `你已成功订阅 ${brand.name} 的邮件更新。` : `You are now subscribed to updates from ${brand.name}.`,
      eyebrow: zh ? '邮件订阅' : 'Subscription',
      title: zh ? '你已成功订阅' : 'You are subscribed',
      paragraphs: zh
        ? [
            `你已成功订阅「${brand.name}」的邮件更新，无需额外确认。`,
            '我们会按照你的偏好发送编辑选中的文章。你可以随时调整偏好或退订。',
          ]
        : [
            `You are now subscribed to updates from ${brand.name}. No further confirmation is needed.`,
            'We send editor-selected posts matching your preferences. You can adjust your preferences or unsubscribe at any time.',
          ],
      action: { label: zh ? '访问网站' : 'Visit website', url: input.url },
      linkHint: zh ? '或复制链接打开：' : 'Or open directly:',
      footnote: zh ? '你的订阅已立即生效。' : 'Your subscription is active immediately.',
      reason: zh
        ? `你收到这封邮件，是因为你订阅了 ${brand.name} 的更新。`
        : `You received this email because you subscribed to updates from ${brand.name}.`,
      preferencesUrl: input.preferencesUrl,
      unsubscribe: { label: input.unsubscribeLabel, url: input.unsubscribeUrl },
    }),
  }
}

export function newsletterEmail(
  brand: EmailBrand,
  input: {
    locale: 'zh' | 'en'
    title: string
    excerpt?: string | null
    url: string
    preferencesUrl?: string
    unsubscribeLabel: string
    unsubscribeUrl: string
  },
): RenderedEmail {
  const zh = input.locale === 'zh'
  const excerpt = text(input.excerpt)
  return {
    subject: input.title,
    ...renderEmail(brand, {
      locale: input.locale,
      preheader: excerpt || (zh ? `来自 ${brand.name} 的最新文章` : `New from ${brand.name}`),
      eyebrow: zh ? '最新发布' : 'New article',
      title: input.title,
      paragraphs: [excerpt || (zh ? `一篇新的文章已发布在 ${brand.name}。` : `A new article has been published on ${brand.name}.`)],
      action: { label: zh ? '阅读全文' : 'Read article', url: input.url },
      linkHint: zh ? '原文链接：' : 'Direct link:',
      reason: zh
        ? `你收到这封邮件，是因为你在 ${brand.name} 订阅了文章更新。`
        : `You are receiving this email because you subscribed to updates from ${brand.name}.`,
      preferencesUrl: input.preferencesUrl,
      unsubscribe: { label: input.unsubscribeLabel, url: input.unsubscribeUrl },
    }),
  }
}

export function smtpTestEmail(brand: EmailBrand): RenderedEmail {
  return {
    subject: `${brand.name} SMTP 测试`,
    ...renderEmail(brand, {
      locale: 'zh',
      preheader: '这是一封测试邮件，用于验证 SMTP 配置。',
      eyebrow: 'SMTP Test',
      title: '邮件通道已就绪',
      paragraphs: [
        `这是一封来自 ${brand.name} 的测试邮件。能收到它，说明当前 SMTP 配置可以正常发信。`,
        'This is a test message confirming your SMTP configuration is delivering mail properly.',
      ],
      action: { label: '访问网站', url: brand.url },
      linkHint: '站点地址：',
      reason: `由 ${brand.name} 后台手动发起的测试邮件。`,
    }),
  }
}
