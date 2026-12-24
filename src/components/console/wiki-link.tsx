import { createContext, useContext, useMemo } from 'react'
import { NodeViewWrapper, type NodeViewProps } from '@tiptap/react'
import { resolveMarkdown, vaultIndex, type VaultItem } from '@/lib/content/vault'
import { useSite } from '../theme-provider'

export function useWikiIndex(notes:VaultItem[]|undefined,media:VaultItem[]|undefined,path:string){
  const lookup=useMemo(()=>vaultIndex([...(notes || []),...(media || [])]),[notes,media])
  return useMemo(()=>({lookup,path}),[lookup,path])
}
export const WikiIndex=createContext<ReturnType<typeof useWikiIndex>|null>(null)

export function WikiLiteral({node}:NodeViewProps){
  const index=useContext(WikiIndex)
  const zh=useSite().locale.startsWith('zh')
  const raw=String(node.attrs.raw)
  const match=raw.match(/^\[\[([^\]]+)\]\]$/)
  if(!index || !match)return <NodeViewWrapper as="span">{raw}</NodeViewWrapper>
  const [target,label]=match[1].replace(/\\\|/g,'|').split('|',2)
  let href=''
  resolveMarkdown(raw,index.path,index.lookup,(_,url)=>{href=url})
  const text=label || target.split('#')[0].split('/').pop()?.replace(/\.md$/i,'') || target
  return <NodeViewWrapper as="span" className="wiki-literal" data-literal={raw} contentEditable={false}>
    {href && /^(?:\/[^/]|https?:\/\/)/i.test(href)
      ? <a href={href} target="_blank" rel="noopener noreferrer" title={raw}>{text}</a>
      : <span className="wiki-missing" title={(zh?'目标未找到或尚未发布 ':'Unresolved or unpublished ')+raw}>{text}</span>}
  </NodeViewWrapper>
}
