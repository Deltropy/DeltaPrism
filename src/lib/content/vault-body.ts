import type { Payload } from 'payload'
import type { EditorialPost } from './posts'
import { mention, preview, publicReferences, resolveMarkdown, vaultIndex, type VaultItem } from './vault'
import { visiblePosts } from '../posts-visibility'
import type { Locale } from '../i18n'

type TextMap = Partial<Record<Locale,string|null>>
type Mention = { en: string; zh: string }
export async function vaultBody(client:Payload, slug:string, posts:EditorialPost[] | Promise<EditorialPost[]>) {
  const [{docs:notes},{docs:media}, index] = await Promise.all([
    client.find({ collection:'posts', depth:0, pagination:false, locale:'all', draft:false,
      where: visiblePosts(), select:{slug:true, vaultPath:true, aliases:true, markdown:true, title:true} }),
    client.find({ collection:'media', depth:0, pagination:false,
      select:{vaultPath:true,filename:true,url:true,mimeType:true,alt:true,filesize:true} }),
    posts,
  ])
  const entries = notes.map(note=>({
    slug:note.slug, path:note.vaultPath || note.slug+'.md', url:'/news/'+encodeURIComponent(note.slug),
    aliases:[note.slug,...(note.aliases || []),...Object.values(note.title as unknown as TextMap).filter((t):t is string=>!!t)],
  }))
  const mediaItems: VaultItem[] = media.flatMap(m=>m.filename && m.url ? [{
    path:m.vaultPath || m.filename, aliases:[m.filename],url:m.url,mime:m.mimeType || '',alt:m.alt || undefined,
    filename:m.filename,size:m.filesize ?? undefined,
  }] : [])
  const lookup = vaultIndex([...entries,...mediaItems])
  const mentions = new Map<string,Mention>()
  const outgoing = new Set<string>()
  const embeds = new Map<string,VaultItem>()
  const markdown:TextMap = {}
  for (const [i,note] of notes.entries()) {
    const texts = (note.markdown || {}) as TextMap
    if (note.slug !== slug) {
      for (const locale of Object.keys(texts) as Locale[]) {
        const source = texts[locale]
        if (!source || !/\[\[|\]\((?!https?:)/.test(source)) continue
        for (const ref of publicReferences(source)) {
          const item = lookup(entries[i].path,ref.target)
          if (item?.slug !== slug) continue
          const entry = mentions.get(note.slug) || { en:'', zh:'' }
          const key = locale === 'zh-CN' ? 'zh' : 'en'
          if (!entry[key]) entry[key] = mention(source,ref.from,ref.to)
          mentions.set(note.slug,entry)
        }
      }
      continue
    }
    for (const locale of Object.keys(texts) as Locale[]) {
      const source = texts[locale]
      if (!source) continue
      markdown[locale] = resolveMarkdown(source,entries[i].path,lookup,(item,url,embed)=>{
        if (embed || item.mime) embeds.set(url,item)
        if (item.slug && item.slug !== slug) outgoing.add(item.slug)
      })
    }
  }
  // Direct file URLs (for example /api/media/file/report.pdf) also become file cards.
  const resolved = Object.values(markdown).join('\n')
  if (resolved) for (const item of mediaItems) if (item.url && resolved.includes(item.url)) embeds.set(item.url,item)
  function excerpt(target:string,url:string) {
    const post = index.find(p=>p.slug===target)
    const source = notes.find(n=>n.slug===target)?.markdown as TextMap | undefined
    const fragment = url.split('#')[1] || ''
    const pick = (locale:'en'|'zh-CN')=>{
      const fallback = post?.excerpt[locale==='en'?'en':'zh']
      if (fallback && !fragment) return fallback
      const md=source?.[locale] || source?.en || source?.['zh-CN'] || ''
      return preview(md,fragment) || fallback || ''
    }
    return {en:pick('en'),zh:pick('zh-CN')}
  }
  return {
    markdown,
    links: index.filter(p=>p.slug !== slug && outgoing.has(p.slug)).map(({slug,title})=>({slug,title})),
    backlinks: index.filter(p=>mentions.has(p.slug)).map(({slug,title})=>({slug,title,excerpt:mentions.get(slug)})),
    embeds:Array.from(embeds,([url,item])=>({
      url,mime:item.mime,alt:item.alt,filename:item.filename,size:item.size,
      excerpt:item.slug ? excerpt(item.slug,url) : undefined,
    })),
  }
}

export function presetVaultBody(slug: string, posts: EditorialPost[]) {
  const entries = posts.map(post => ({
    slug: post.slug,
    path: post.slug + '.md',
    url: '/news/' + encodeURIComponent(post.slug),
    aliases: [post.slug, post.title.en, post.title.zh].filter(Boolean),
  }))
  const lookup = vaultIndex(entries)
  const mentions = new Map<string, Mention>()
  const outgoing = new Set<string>()
  const markdown: TextMap = {}

  for (const [i, post] of posts.entries()) {
    const texts = (post.markdown || {}) as TextMap
    if (post.slug !== slug) {
      for (const locale of Object.keys(texts) as Locale[]) {
        const source = texts[locale]
        if (!source || !/\[\[|\]\((?!https?:)/.test(source)) continue
        for (const ref of publicReferences(source)) {
          const item = lookup(entries[i].path, ref.target)
          if (item?.slug !== slug) continue
          const entry = mentions.get(post.slug) || { en: '', zh: '' }
          const key = locale === 'zh-CN' ? 'zh' : 'en'
          if (!entry[key]) entry[key] = mention(source, ref.from, ref.to)
          mentions.set(post.slug, entry)
        }
      }
      continue
    }
    for (const locale of Object.keys(texts) as Locale[]) {
      const source = texts[locale]
      if (!source) continue
      markdown[locale] = resolveMarkdown(source, entries[i].path, lookup, (item) => {
        if (item.slug && item.slug !== slug) outgoing.add(item.slug)
      })
    }
  }

  return {
    markdown,
    links: posts.filter(p => p.slug !== slug && outgoing.has(p.slug)).map(({ slug: s, title }) => ({ slug: s, title })),
    backlinks: posts.filter(p => mentions.has(p.slug)).map(({ slug: s, title }) => ({ slug: s, title, excerpt: mentions.get(s) })),
  }
}
