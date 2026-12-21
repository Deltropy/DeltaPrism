import { anchor } from './anchor'
import { unified } from 'unified'
import parse from 'remark-parse'
import math from 'remark-math'
import gfm from 'remark-gfm'
import { visit, SKIP } from 'unist-util-visit'
import type { RootContent } from 'mdast'

export interface VaultItem {
  path: string
  aliases: string[]
  url: string
  slug?: string
  mime?: string
  alt?: string
  filename?: string
  size?: number
}
export interface VaultReference {
  from: number
  to: number
  target: string
  label: string
  embed: boolean
}

const parser = unified().use(parse).use(math).use(gfm)
function decode(s: string) {
  try { return decodeURIComponent(s) } catch { return s }
}
function normalize(s: string) {
  return s.trim().normalize('NFC').replace(/\.md$/i,'').toLowerCase()
}
function urlKey(value: string) {
  let path = value.trim()
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(path)) {
    try { path = new URL(path).pathname } catch { /* keep original */ }
  }
  return decode(path.split(/[?#]/, 1)[0]).replace(/^\/+/, '')
}
export function vaultIndex(items: VaultItem[]) {
  const paths = new Map<string,VaultItem|null>()
  const names = new Map<string,VaultItem|null>()
  const urls = new Map<string,VaultItem|null>()
  function add(map: typeof paths, key: string, item: VaultItem) {
    const k = normalize(key)
    if (k) map.set(k, map.has(k) && map.get(k) !== item ? null : item)
  }
  for (const item of items) {
    add(paths,item.path,item)
    const parts = item.path.split('/')
    for (let i=0;i<parts.length;i++) add(names,parts.slice(i).join('/'),item)
    for (const name of item.aliases) add(names,name,item)
    if (item.url) add(urls,urlKey(item.url),item)
  }
  return (source:string, target:string) => {
    const [file] = target.split('#',2).map(decode)
    if (!file) return paths.get(normalize(source))
    const local = source.split('/').slice(0,-1)
    for (const part of file.split('/')) {
      if (part === '..') local.pop()
      else if (part && part !== '.') local.push(part)
    }
    const direct = normalize(file.replace(/^\//,''))
    const relative = normalize(local.join('/'))
    const keys = file.includes('/') ? [direct,relative] : [relative,direct]
    for (const key of keys) if (paths.has(key)) return paths.get(key)
    const byName = names.get(direct)
    if (byName !== undefined) return byName
    return urls.get(normalize(urlKey(file)))
  }
}

// Only cache parsed link positions. Resolve visibility, aliases and destinations on each request.
const publicRefs = new Map<string, VaultReference[]>()
let cachedChars = 0
export function publicReferences(source: string) {
  const hit = publicRefs.get(source)
  if (hit) return hit
  const refs = references(source, { rootRelative: true })
  if (source.length <= 256_000) {
    for (const key of publicRefs.keys()) {
      if (cachedChars + source.length <= 2_000_000 && publicRefs.size < 512) break
      publicRefs.delete(key)
      cachedChars -= key.length
    }
    publicRefs.set(source, refs)
    cachedChars += source.length
  }
  return refs
}

export function references(source:string, options:{rootRelative?:boolean}={}) {
  const refs:VaultReference[] = []
  if (!source.includes('[')) return refs
  visit(parser.parse(source), node => {
    const start = node.position?.start.offset
    const end = node.position?.end.offset
    if (start == null || end == null) return
    if (node.type==='link' || node.type==='image') {
      // Site-relative URLs are only resolved for public rendering; vault imports
      // keep treating them as ordinary external links.
      const external = /^[a-z][a-z0-9+.-]*:/i.test(node.url) || node.url.startsWith('//')
      const siteRelative = node.url.startsWith('/')
      if (!external && (options.rootRelative || !siteRelative)) refs.push({
        from:start,to:end,target:node.url,embed:node.type==='image',
        label:node.type==='image' ? node.alt || '' : plain(node),
      })
      return SKIP
    }
    if (node.type!=='text') return
    const raw = source.slice(start,end)
    for (const match of raw.matchAll(/(?<![\\!])(!?)\[\[([^\[\]\n]+)\]\]/g)) {
      const [target,label=''] = match[2].replace(/\\\|/g,'|').split('|',2)
      const from = start + match.index
      refs.push({from,to:from+match[0].length,target:target.trim(),label,embed:!!match[1]})
    }
  })
  return refs
}

function plain(node:RootContent):string {
  return 'value' in node ? node.value : 'children' in node ? node.children.map(plain).join('') : ''
}

export function resolveMarkdown(source:string, current:string, resolve:ReturnType<typeof vaultIndex>,
  onLink:(item:VaultItem, url:string, embed:boolean)=>void) {
  let output='', cursor=0
  for (const ref of publicReferences(source)) {
    const item = resolve(current,ref.target)
    if (!item) continue
    const [file,fragment] = ref.target.split('#',2)
    const hash = fragment ? '#' + (item.slug ? encodeURIComponent(anchor(decode(fragment))) :
      /^page=\d+$/.test(fragment) ? fragment : encodeURIComponent(fragment)) : ''
    const url = item.url + hash
    onLink(item,url,ref.embed)
    const label = (ref.label || item.alt || decode(file).split('/').pop()?.replace(/\.md$/i,'') || fragment || item.path)
      .replace(/[\\[\]]/g,'\\$&').replace(/[\r\n]/g,' ')
    output += source.slice(cursor,ref.from) + (ref.embed ? '!' : '') + '[' + label + '](<' + url.replace(/[<>\s]/g,encodeURIComponent) + '>)'
    cursor = ref.to
  }
  return output + source.slice(cursor)
}

// Plain-text context around a reference, used for linked mentions in backlinks.
export function mention(source:string, from:number, to:number, max=160) {
  const before = source.slice(0,from)
  const after = source.slice(to)
  const lineStart = before.lastIndexOf('\n') + 1
  const isList = /^\s*(?:[-*+]|\d+[.)])\s+/.test(before.slice(lineStart))
  let start:number
  let end:number
  if (isList) {
    start = lineStart
    const next = after.indexOf('\n')
    end = next >= 0 ? next : after.length
  } else {
    const cut = Math.max(before.lastIndexOf('\n\n'),before.lastIndexOf('\n#'))
    start = cut < 0 ? 0 : cut + (before.startsWith('\n\n',cut) ? 2 : 1)
    const next = after.search(/\n\s*\n|\n#{1,6}\s/)
    end = next >= 0 ? next : after.length
  }
  const paragraph = before.slice(start) + source.slice(from,to) + after.slice(0,end)
  const text = paragraph
    .replace(/^\s*(?:[-*+]|\d+[.)])\s+/,'')
    .replace(/!?\[\[([^\]|]+)\|([^\]]+)\]\]/g,'$2')
    .replace(/!?\[\[([^\]]+)\]\]/g,'$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g,'$1')
    .replace(/\[([^\]]*)\]\([^)]*\)/g,'$1')
    .replace(/[`*_~>#]/g,'')
    .replace(/\s+/g,' ')
    .trim()
  return text.length > max ? text.slice(0,max - 1).trimEnd() + '…' : text
}

// Use plain text for note previews so cyclic embeds cannot recurse.
export function preview(source:string, hash:string) {
  const section = hash ? decode(hash) : ''
  const parts:string[]=[]
  let level=section ? 0 : 7
  for (const node of parser.parse(source).children) {
    const value = plain(node).trim()
    if (!value) continue
    const block = value.match(/(?:^|\s)\^([\w-]+)$/)
    if (block && anchor(block[1])===section) return value.slice(0,-block[0].length).slice(0,320)
    if (node.type==='heading') {
      if (node.depth<=level && section) break
      if (anchor(value)===section) level=node.depth
    } else if (level && node.type==='paragraph') {
      parts.push(value.replace(/\s+\^[\w-]+$/,''))
      if (parts.join(' ').length>=320) break
    }
  }
  return parts.join(' ').slice(0,320)
}
