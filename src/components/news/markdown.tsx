'use client'

import { VaultEmbed, noteAnchors } from './vault-render'
import { FileCard } from './file-preview'
import { findAsset, isNonMediaFile } from '@/lib/content/vault-files'
import type { EditorialPost } from '@/lib/content/posts'
import { ArticleLink, isArticle } from './article-link'
import Markdown from 'react-markdown'
import highlight from 'rehype-highlight'
import { codeLanguages } from './code-languages'
import { MarkdownMetrics, ResultRows, ResultRow } from '../studies/result-graphics'
import { DiagramViewer } from './diagram-viewer'
import gfm from 'remark-gfm'
import math from 'remark-math'
import katex from 'rehype-katex'
import { useEffect, useState, type ReactNode } from 'react'
import { Check, Copy } from 'lucide-react'
import { useSite } from '../theme-provider'
import 'katex/dist/katex.min.css'
import './markdown.css'

function textOf(children: ReactNode): string {
  if (typeof children === 'string' || typeof children === 'number') return String(children)
  if (Array.isArray(children)) return children.map(textOf).join('')
  if (children && typeof children === 'object' && 'props' in children) {
    return textOf((children as { props?: { children?: ReactNode } }).props?.children)
  }
  return ''
}

let serial = 0
function Diagram({ source }: { source: string }) {
  const { resolvedTheme, locale } = useSite()
  const [image, setImage] = useState<string>()
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let active = true
    setImage(undefined)
    setFailed(false)
    async function render() {
      if (source.length > 30000 || /%%\s*\{|^\s*---/.test(source)) throw Error('Unsupported diagram options')
      const { default: engine } = await import('mermaid')
      if (!active) return
      engine.initialize({
        startOnLoad: false, suppressErrorRendering: true, securityLevel: 'strict', theme: resolvedTheme === 'dark' ? 'dark' : 'neutral',
      })
      const { svg } = await engine.render('dpChart' + ++serial, source)
      if (active) setImage('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg))
    }
    render().catch(() => { if (active) setFailed(true) })
    return () => { active = false }
  }, [source, resolvedTheme])
  const zh = locale.startsWith('zh')
  if (image) return <DiagramViewer zh={zh} src={image} alt={zh ? 'Mermaid 图表' : 'Mermaid diagram'} />
  return <>{failed && <span role="alert">{zh ? '图表无法渲染，请检查语法。' : 'Could not render diagram. Check the syntax.'}</span>}
    <pre><code>{source}</code></pre></>
}

function CodePre({ children }: { children?: ReactNode }) {
  const { locale } = useSite()
  const zh = locale.startsWith('zh')
  const [copied, setCopied] = useState(false)
  const raw = textOf(children).replace(/\n$/, '')
  const language =
    children &&
    typeof children === 'object' &&
    'props' in children &&
    (children as { props?: { className?: string } }).props?.className

  if (language === 'language-metrics') return <MarkdownMetrics source={raw}/>
  if (language === 'language-mermaid') return <>{children}</>

  const label = typeof language === 'string' && language.match(/(?:^|\s)language-([^\s]+)/)?.[1]
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(raw)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      // Clipboard API may be unavailable
    }
  }

  return (
    <div className="dp-code-block">
      {label && <span className="dp-code-language">{label}</span>}
      <button type="button" className="dp-code-copy" onClick={copy} aria-label={zh ? '复制代码' : 'Copy code'}>
        {copied ? <Check size={13} /> : <Copy size={13} />}
        <span>{copied ? (zh ? '已复制' : 'Copied') : (zh ? '复制' : 'Copy')}</span>
      </button>
      <pre>{children}</pre>
    </div>
  )
}

export function MarkdownArticle({ source, embeds }: { source: string; embeds?:EditorialPost['embeds'] }) {
  useEffect(()=>{
    if (!location.hash.startsWith('#note-')) return
    try { document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView() } catch { return }
  },[source])
  return <div className="dp-markdown">
    <Markdown remarkPlugins={[gfm, math, noteAnchors]} rehypePlugins={[[highlight, codeLanguages], [katex,{ trust:false, maxSize: 20, maxExpand: 1000 }]]}
      components={{
        img({src,alt}) { return typeof src === 'string' && src ? <VaultEmbed src={src} alt={alt || ''} embeds={embeds}/> : alt },
        a({href,children,...rest}) {
          const { node: _node, ...props } = rest as typeof rest & { node?: unknown }
          if (typeof href === 'string') {
            if (isArticle(href)) return <ArticleLink href={href} {...props}>{children}</ArticleLink>
            const asset = findAsset(href, embeds)
            if (asset && isNonMediaFile(asset.mime, asset.filename)) {
              const label = textOf(children).trim()
              return <FileCard asset={asset} label={label && label !== asset.filename ? label : undefined} />
            }
          }
          return <a href={href} {...props}>{children}</a>
        },
        pre({ children }) { return <CodePre>{children}</CodePre> },
        code({ className, children }) {
          return className === 'language-mermaid'
            ? <Diagram source={String(children).trim()} />
            : <code className={className}>{children}</code>
        },
        tbody({children}) { return <ResultRows>{children}</ResultRows> },
        tr({children,node}) {
          return node?.children.some(cell=>cell.type==='element' && cell.tagName==='th')
            ? <tr>{children}</tr> : <ResultRow>{children}</ResultRow>
        },
        table({ children }) { return <div className="dp-table"><table>{children}</table></div> },
      }}>
      {source}
    </Markdown>
  </div>
}
