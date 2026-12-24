'use client'

import { useEffect,useRef,useState } from 'react'
import { NodeViewContent,NodeViewWrapper,ReactNodeViewRenderer,type NodeViewProps } from '@tiptap/react'
import { Check,Eye,FileCode2,PencilLine } from 'lucide-react'
import katex from 'katex'
import { Literal } from '../console/editor-markdown'
import { DocumentEditor } from '../console/document-editor'
import { HighlightedCode } from '../console/code-language'
import { MarkdownArticle } from '../news/markdown'
import { useSite } from '../theme-provider'
import '../../app/(console)/console.css'
import './prism-draft.css'

function DraftBlock({node,editor,getPos}:NodeViewProps){
  const [editing,setEditing]=useState(false)
  const zh=useSite().locale.startsWith('zh')
  const lang=node.attrs.language
  const rich=['metrics','mermaid','math'].includes(lang)
  // The caret can also arrive via an insertion or arrow keys.
  useEffect(()=>{
    if(!rich)return
    function reveal(){
      if(!editor.isFocused || editor.isDestroyed)return
      const pos=getPos()
      const {from,to}=editor.state.selection
      if(pos!==undefined && from>pos && to<pos+node.nodeSize)setEditing(true)
    }
    reveal()
    editor.on('focus',reveal).on('selectionUpdate',reveal)
    return ()=>{editor.off('focus',reveal).off('selectionUpdate',reveal)}
  },[editor,getPos,node.nodeSize,rich])
  const label=editing?(zh?'完成':'Done'):lang==='metrics'?(zh?'编辑数据':'Edit data'):(zh?'编辑代码':'Edit code')
  return <NodeViewWrapper className="my-4">
    {rich && <div contentEditable={false}>
      <div className="flex items-center justify-between gap-2 text-xs text-[var(--dim)]">
        <span className="font-mono">{lang}</span>
        <button type="button" className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-2 hover:bg-[var(--panel)]"
          onClick={()=>{
            setEditing(!editing)
            const pos=getPos()
            if(pos===undefined)return
            if(editing)editor.commands.setNodeSelection(pos)
            else editor.commands.setTextSelection(pos+1)
            if(!editing)requestAnimationFrame(()=>{if(!editor.isDestroyed)editor.commands.focus()})
          }}>
          {editing?<Check size={14}/>:<PencilLine size={14}/>}{label}
        </button>
      </div>
      {!editing && <MarkdownArticle source={['```'+lang,node.textContent,'```'].join('\n')}/>}
    </div>}
    <pre hidden={rich&&!editing} className="hljs"><NodeViewContent<"code"> as="code"/></pre>
  </NodeViewWrapper>
}

function InlineLiteral({node}:NodeViewProps){
  const raw=String(node.attrs.raw)
  const ref=useRef<HTMLSpanElement>(null)
  useEffect(()=>{
    if(!ref.current || !raw.startsWith('$'))return
    const width=raw.startsWith('$$')?2:1
    katex.render(raw.slice(width,-width),ref.current,{
      displayMode:width===2,throwOnError:false,trust:false,maxSize:20,maxExpand:1000,
    })
  },[raw])
  return <NodeViewWrapper as="span" contentEditable={false} title={raw}>
    {raw.startsWith('$')?<span ref={ref}/>:raw}
  </NodeViewWrapper>
}

const DemoLiteral=Literal.extend({addNodeView:()=>ReactNodeViewRenderer(InlineLiteral,{as:'span'})})
const DemoCode=HighlightedCode.extend({addNodeView:()=>ReactNodeViewRenderer(DraftBlock)})
const demo={code:DemoCode,literal:DemoLiteral}
const modes=['write','markdown','preview'] as const
const icons=[PencilLine,FileCode2,Eye]
export default function Draft({zh}: {zh:boolean}) {
  const [draft,setSource]=useState<string>()
  const [language,setLanguage]=useState(zh)
  const sampleLanguage=draft===undefined?zh:language
  function change(text:string){
    setLanguage(sampleLanguage)
    setSource(text)
  }
  const source=draft ?? [
    zh?'## 本周更新':'## This week',
    zh?'**示例** · 翻译进度':'**Example** · Translation progress',
    '```metrics\n'+JSON.stringify([{label:'English',value:100,suffix:'%'},{label:'中文',value:80,suffix:'%'}],null,2)+'\n```',
    zh?'| 语言 | 已完成 |\n| --- | ---: |\n| English | 10 / 10 |\n| 中文 | 8 / 10 |':'| Language | Complete |\n| --- | ---: |\n| English | 10 / 10 |\n| 中文 | 8 / 10 |',
  ].join('\n\n')
  const [mode,setMode]=useState<typeof modes[number]>('write')
  return <div className="dp-console-root prism-draft">
    <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
      <div className="flex rounded-xl bg-[var(--c-muted)] p-1">
        {modes.map((value,i)=>{
          const Icon=icons[i]
          return <button key={value} type="button" aria-pressed={mode===value} onClick={()=>setMode(value)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-2 text-xs font-medium text-[var(--dim)] aria-pressed:bg-[var(--surface)] aria-pressed:text-[var(--ink)] aria-pressed:shadow-sm sm:px-4 sm:text-sm">
            <Icon size={15}/>{(zh?['写作','Markdown','预览']:['Write','Markdown','Preview'])[i]}
          </button>
        })}
      </div>
      <span className="text-xs text-[var(--dim)]">{zh?'仅保留在当前页面':'Local to this page'}</span>
    </div>
    {mode==='markdown'?<textarea aria-label="Markdown" spellCheck={false} value={source} onChange={e=>change(e.target.value)}
      className="block min-h-96 w-full resize-y rounded-xl bg-[var(--panel)] p-4 font-mono text-sm leading-7"/>:
      <div hidden={mode!=='write'}>
        <DocumentEditor key={String(sampleLanguage)} initialContent={source} onChange={change} demo={demo}/>
      </div>}
    {mode==='preview' && <div className="prism-reading dp-paper overflow-auto border-t border-[var(--line)] py-5"><MarkdownArticle source={source}/></div>}
  </div>
}
