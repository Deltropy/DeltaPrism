export interface OgImageParams {
  title: string
  category?: string
  author?: string
  site?: string
  accent?: string
}

function trimParam(value: string | undefined, max: number): string {
  return (value || '').replace(/\s+/g, ' ').trim().slice(0, max)
}

export function ogImageUrl(params: OgImageParams): string {
  const qs = new URLSearchParams()
  const title = trimParam(params.title, 120)
  const category = trimParam(params.category, 40)
  const author = trimParam(params.author, 50)
  const site = trimParam(params.site, 40)
  const accent = /^#[0-9a-fA-F]{6}$/.test(params.accent || '') ? params.accent! : ''

  if (title) qs.set('title', title)
  if (category) qs.set('category', category)
  if (author) qs.set('author', author)
  if (site) qs.set('site', site)
  if (accent) qs.set('accent', accent)
  return `/api/og?${qs.toString()}`
}
