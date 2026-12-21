import { ArticleLink } from './article-link'
import { visit } from 'unist-util-visit'
import type { Root, RootContent } from 'mdast'
import type { EditorialPost } from '@/lib/content/posts'
import { anchor } from '@/lib/content/anchor'
import { fileNameFromUrl, findAsset, isNonMediaFile } from '@/lib/content/vault-files'
import { useSite } from '../theme-provider'
import { FileCard } from './file-preview'

function text(node:RootContent):string {
  return 'value' in node ? node.value : 'children' in node ? node.children.map(text).join('') : ''
}
export function noteAnchors() {
  return (tree:Root) => {
    const used = new Set<string>()
    visit(tree,node=>{
      if (node.type !== 'heading' && node.type !== 'paragraph') return
      const last = node.children.at(-1)
      const block = last?.type==='text' && last.value.match(/(?:^|\s)\^([\w-]+)$/)
      if (block && last.type==='text') last.value=last.value.slice(0,-block[0].length)
      if (!block && node.type !== 'heading') return
      const base = anchor(block ? block[1] : text(node))
      let id = base, n=1
      while (used.has(id)) id=base+'-'+n++
      used.add(id)
      node.data = {...node.data,hProperties:{id}}
    })
  }
}

export function VaultEmbed({src,alt,embeds}:{src:string;alt:string;embeds:EditorialPost['embeds']}) {
  const lang = useSite().locale.startsWith('zh') ? 'zh' : 'en'
  const asset = findAsset(src,embeds) || (isNonMediaFile(undefined,src) ? { url:src, filename:fileNameFromUrl(src) } : undefined)
  const size = alt.match(/^(\d+)(?:x(\d+))?$/)
  const width = size ? Math.min(Number(size[1]),4096) : undefined
  const label = (size ? asset?.alt : alt) || src.split('/').pop() || ''
  if (asset?.excerpt) return <ArticleLink className="vault-card" href={src}>{label}<span>{asset.excerpt[lang]}</span></ArticleLink>
  if (asset?.mime?.startsWith('video/')) return <video aria-label={label} controls preload="metadata" width={width} src={src}/>
  if (asset?.mime?.startsWith('audio/')) return <audio aria-label={label} controls preload="none" src={src}/>
  if (!asset || !isNonMediaFile(asset.mime,asset.filename || label)) return <img loading="lazy" src={src} alt={label} width={width}
    height={size?.[2] ? Math.min(Number(size[2]),4096) : undefined}/>
  return <FileCard asset={asset} label={size ? undefined : alt || undefined}/>
}
