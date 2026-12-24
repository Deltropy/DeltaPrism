import { Literal, restoreTypedLinks } from './editor-markdown'
import { useRef, useState } from 'react'
import { EditorContent, useEditor } from '@tiptap/react'
import { HighlightedCode } from './code-language'
import StarterKit from '@tiptap/starter-kit'
import Placeholder from '@tiptap/extension-placeholder'
import Image from '@tiptap/extension-image'
import { TableKit } from '@tiptap/extension-table'
import { Markdown } from '@tiptap/markdown'
import { ChartBar, ImagePlus, ListTree, Loader2, Network, Table2, FileCode2 } from 'lucide-react'
import { useSite } from '../theme-provider'
import { EditorOutline } from './editor-outline'
import { EditorFormatting } from './editor-formatting'
import { ToolButton } from './tool-button'
import { Textarea } from '../ui/input'
import './document-editor.css'

// DeltaRAG Studio DocumentEditor, using the Console media API and Markdown storage.
export function DocumentEditor({initialContent,onChange,demo}:{
  initialContent:string;onChange:(markdown:string)=>void;demo?:{code:typeof HighlightedCode;literal:typeof Literal}
}) {
  const zh=useSite().locale.startsWith('zh')
  const [outlineOpen,setOutlineOpen]=useState(false)
  const [uploading,setUploading]=useState(false)
  const [error,setError]=useState('')
  const [source,setSource]=useState(false)
  const imageInput=useRef<HTMLInputElement>(null)
  const editor=useEditor({
    immediatelyRender:false,
    extensions:[
      demo?.code ?? HighlightedCode,
      StarterKit.configure({codeBlock:false, heading:{levels:[1,2,3,4,5,6]},link:{openOnClick:false,autolink:true}}),
      Placeholder.configure({placeholder:zh?'开始写作…':'Start writing…'}),
      Image, TableKit, demo?.literal ?? Literal, Markdown,
    ],
    content:initialContent,
    contentType:'markdown',
    editorProps:{attributes:{class:'studio-prose',role:'textbox','aria-label':zh?'文章正文':'Article body'}},
    onUpdate:({editor:instance})=>onChange(restoreTypedLinks(instance.getMarkdown())),
  })
  async function upload(file:File){
    if(!editor)return
    setUploading(true)
    setError('')
    try{
      const data=new FormData()
      data.append('file',file)
      const alt=file.name.replace(/\.[^.]+$/,'')
      data.append('_payload',JSON.stringify({alt}))
      const response=await fetch('/api/media',{method:'POST',body:data})
      const {doc}=await response.json()
      if(!response.ok||!doc?.url)throw Error()
      if(!editor.isDestroyed)editor.chain().focus().setImage({src:doc.url,alt}).run()
    }catch{setError(zh?'图片上传失败，请重试。':'Image upload failed. Try again.')}
    finally{setUploading(false)}
  }
  if(!editor)return <div className="min-h-96" aria-busy="true"/>
  return <div className="relative min-w-0">
    <div className="flex flex-wrap items-center gap-1 border-y border-[var(--line)] py-2">
      {!source && <>
        <ToolButton label={zh?'文章目录':'Outline'} active={outlineOpen} onClick={()=>setOutlineOpen(!outlineOpen)}><ListTree size={15}/></ToolButton>
        <EditorFormatting editor={editor} editable/>
        {!demo && <><input ref={imageInput} type="file" hidden accept="image/png,image/jpeg,image/webp" onChange={e=>{
          const file=e.target.files?.[0]
          e.target.value=''
          if(file)void upload(file)
        }}/>
        <ToolButton label={zh?'插入图片':'Insert image'} disabled={uploading} onClick={()=>imageInput.current?.click()}>
          {uploading?<Loader2 size={15} className="animate-spin"/>:<ImagePlus size={15}/>}
        </ToolButton></>}
        <ToolButton label={zh?'插入表格':'Insert table'} onClick={()=>editor.chain().focus().insertTable({rows:3,cols:3}).run()}><Table2 size={15}/></ToolButton>
        <ToolButton label={zh?'插入动态图表':'Insert animated chart'} onClick={()=>editor.chain().focus().insertContent({
          type:'codeBlock',attrs:{language:'metrics'},content:[{type:'text',text:JSON.stringify([
            {label:zh?'第一版':'Version 1',value:60,suffix:'%'},{label:zh?'第二版':'Version 2',value:85,suffix:'%'},
          ],null,2)}]}).run()}><ChartBar size={15}/></ToolButton>
        <ToolButton label="Mermaid" onClick={()=>editor.chain().focus().insertContent({type:'codeBlock',attrs:{language:'mermaid'},content:[{type:'text',text:'flowchart LR\n  A --> B'}]}).run()}><Network size={15}/></ToolButton>
      </>}
      {!demo && <ToolButton label={source?(zh?'返回可视化编辑':'Visual editor'):'Markdown'} active={source} disabled={uploading}
        onClick={()=>{
          if(source)editor.commands.setContent(initialContent,{contentType:'markdown',emitUpdate:false})
          setOutlineOpen(false)
          setSource(!source)
        }}><FileCode2 size={15}/></ToolButton>}
    </div>
    {outlineOpen && <div className="absolute z-10 w-full max-w-xs shadow-xl">
      <EditorOutline editor={editor} onCollapse={()=>setOutlineOpen(false)}/>
    </div>}
    {error && <p role="alert">{error}</p>}
    {source?<Textarea value={initialContent} onChange={e=>onChange(e.target.value)} className="min-h-[55vh] font-mono"/>:<EditorContent editor={editor}/>}
  </div>
}
