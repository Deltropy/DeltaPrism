import { demo, siteUrl } from './preset'
import { liveProducts, productPath } from './products'
import { articleBody, articles, pages, settings } from './public-content'
import { searchDescription, siteTitle } from './site-metadata'
import { SITE_CONFIG } from '@/config/site'
import type { EditorialPost } from './content/posts'
import type { SiteSetting } from '@/payload-types'

export type LlmsInput = {
  base: string
  title: string
  description: string
  products: Array<{ name: string; path: string; summary: string }>
  docs: Array<{ title: string; path: string; description: string }>
  posts: EditorialPost[]
  bodies?: Record<string, string>
}

export function renderLlmsTxt(input: LlmsInput): string {
  const lines: string[] = [
    `# ${input.title}`,
    '',
    `> ${input.description}`,
    '',
    `- Site: ${input.base}`,
    `- Full text: ${input.base}/llms-full.txt`,
    `- RSS: ${input.base}/rss.xml`,
    `- Sitemap: ${input.base}/sitemap.xml`,
    '',
  ]

  if (input.products.length) {
    lines.push('## Products', '')
    for (const item of input.products) {
      const desc = item.summary ? `: ${item.summary}` : ''
      lines.push(`- [${item.name}](${input.base}${item.path})${desc}`)
    }
    lines.push('')
  }

  if (input.docs.length) {
    lines.push('## Documentation & Pages', '')
    for (const doc of input.docs) {
      const desc = doc.description ? `: ${doc.description}` : ''
      lines.push(`- [${doc.title}](${input.base}${doc.path})${desc}`)
    }
    lines.push('')
  }

  if (input.posts.length) {
    lines.push('## Articles', '')
    for (const post of input.posts) {
      const summary = post.excerpt.en || post.excerpt.zh
      const desc = summary ? `: ${summary}` : ''
      lines.push(`- [${post.title.en}](${input.base}/news/${post.slug}) (${post.publishedAt})${desc}`)
    }
    lines.push('')
  }

  return lines.join('\n')
}

export function renderLlmsFullTxt(input: LlmsInput): string {
  const sections: string[] = [renderLlmsTxt(input).trimEnd()]
  if (input.posts.length) {
    sections.push('', '---', '', '# Full Articles')
    for (const post of input.posts) {
      if (post.passwordProtected) continue
      const md = input.bodies?.[post.slug]?.trim()
      const fallback = post.sections
        .map((s) => `### ${s.heading.en}\n\n${s.paragraphs.en.join('\n\n')}`)
        .join('\n\n')
      const content = md || fallback || post.excerpt.en || post.excerpt.zh
      sections.push(
        '',
        `## ${post.title.en}`,
        '',
        `- URL: ${input.base}/news/${post.slug}`,
        `- Published: ${post.publishedAt}`,
        `- Category: ${post.category}`,
        ...(post.tags.length ? [`- Tags: ${post.tags.join(', ')}`] : []),
        '',
        content,
      )
    }
  }
  return sections.join('\n') + '\n'
}

function buildProducts(s: Partial<SiteSetting>) {
  return liveProducts(s, demo)
    .filter((p) => p.listed)
    .map((p) => ({
      name: p.name,
      path: productPath(p.slug),
      summary: (p.summary || p.summaryZh || '').trim(),
    }))
}

export async function loadLlmsData(includeBodies = false): Promise<LlmsInput> {
  const [site, postList, pageList] = await Promise.all([settings(), articles(), pages()])
  const base = siteUrl(site).replace(/\/$/, '')
  const title = siteTitle(site, 'en', demo) || SITE_CONFIG.organization
  const description = searchDescription(site, demo) || title
  const docs = pageList.map((p) => ({
    title: p.title.en,
    path: p.path || `/p/${p.slug}`,
    description: p.description.en,
  }))
  const bodies: Record<string, string> = {}
  if (includeBodies) {
    const loaded = await Promise.all(
      postList
        .filter((post) => !post.passwordProtected)
        .slice(0, 40)
        .map(async (post) => {
          const body = await articleBody(post.slug, postList)
          const md = ('markdown' in body ? body.markdown : undefined) as Partial<Record<'en' | 'zh-CN', string>> | undefined
          const text = md?.en?.trim() || md?.['zh-CN']?.trim() || ''
          return [post.slug, text] as const
        }),
    )
    for (const [slug, text] of loaded) {
      if (text) bodies[slug] = text
    }
  }
  return {
    base,
    title,
    description,
    products: buildProducts(site),
    docs,
    posts: postList,
    bodies: includeBodies ? bodies : undefined,
  }
}
