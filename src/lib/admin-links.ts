/** Match the CMS root and its child routes, including absolute and relative links. */
export function isAdminLink(href: string) {
  try {
    const { pathname } = new URL(href, 'https://site.invalid/')
    return /^\/(?:admin|console)(?:\/|$)/.test(decodeURIComponent(pathname))
  } catch {
    return false
  }
}

export function consoleHref(href: string) {
  return href.replace(/^\/admin(\/login)?\/?(?=[?#]|$)/, '/console$1')
}

export function normalizeConsoleLinks(links?: { href?: string | null }[] | null) {
  for (const item of links ?? []) {
    if (typeof item?.href === 'string') {
      item.href = consoleHref(item.href)
    }
  }
}
