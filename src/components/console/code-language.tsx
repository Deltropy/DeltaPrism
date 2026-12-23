import { CodeBlockLowlight } from '@tiptap/extension-code-block-lowlight'
import type { Editor } from '@tiptap/react'
import * as Select from '@radix-ui/react-select'
import { ChevronDown, Code2 } from 'lucide-react'
import { createLowlight } from 'lowlight'
import { codeLanguages } from '../news/code-languages'
import { Option } from './controls'
import '../news/code-colors.css'

const lowlight = createLowlight(codeLanguages.languages)
lowlight.registerAlias(codeLanguages.aliases)
lowlight.registerAlias('plaintext', ['metrics', 'mermaid', 'math'])
export const HighlightedCode = CodeBlockLowlight.configure({
  lowlight: {
    ...lowlight,
    highlightAuto: (text:string) => lowlight.highlightAuto(text, {subset:codeLanguages.subset}),
  },
  HTMLAttributes: {class:'hljs'},
})

const names:Record<string,string> = {
  javascript:'JavaScript', typescript:'TypeScript', python:'Python', bash:'Bash', shell:'Shell session',
  java:'Java', cpp:'C++', csharp:'C#', go:'Go', rust:'Rust', powershell:'PowerShell',
  dockerfile:'Dockerfile', objectivec:'Objective-C', vbnet:'VB.NET', graphql:'GraphQL',
  makefile:'Makefile', matlab:'MATLAB', markdown:'Markdown', nginx:'Nginx',
  yaml:'YAML', json:'JSON', html:'HTML', xml:'XML', css:'CSS', scss:'SCSS', sql:'SQL',
  jsx:'JSX', tsx:'TSX', php:'PHP', ini:'INI', dos:'Batch', wasm:'WebAssembly',
}
const languages = [...lowlight.listLanguages(), 'html','jsx','tsx']
  .filter(key=>!['plaintext','php-template','python-repl'].includes(key))
  .map(key=>[key,names[key] || key[0].toUpperCase()+key.slice(1)])
  .sort((a,b)=>a[1].localeCompare(b[1],'en'))

export function CodeLanguage({editor,zh,disabled}:{editor:Editor;zh:boolean;disabled:boolean}) {
  const active=editor.isActive('codeBlock')
  const current=active ? editor.getAttributes('codeBlock').language || 'auto' : ''
  const label=zh?'代码块':'Code block'
  const options=[
    ['auto',zh?'自动识别':'Auto detect'],['plaintext',zh?'纯文本':'Plain text'],...languages,
  ]
  if(current && !options.some(([key])=>key===current)) options.unshift([current,current])
  return <Select.Root value={current} disabled={disabled} onValueChange={key=>{
    const chain=editor.chain().focus()
    const language=key==='auto'?null:key
    if(key==='paragraph') chain.setParagraph().run()
    else if(active) chain.updateAttributes('codeBlock',{language}).run()
    else chain.setCodeBlock(language ? {language} : undefined).run()
  }}>
    <Select.Trigger aria-label={label} title={label}
      className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-1.5 text-xs hover:bg-[var(--c-muted)] data-[state=open]:bg-[var(--c-muted)]">
      <Code2 size={15}/><Select.Value placeholder=""/><ChevronDown size={12}/>
    </Select.Trigger>
    <Select.Portal container={editor.view.dom.closest<HTMLElement>('.dp-console-root')}>
      <Select.Content position="popper" sideOffset={6} collisionPadding={10}
        onCloseAutoFocus={event=>{event.preventDefault();editor.commands.focus()}}
        className="z-[130] max-h-[min(22rem,var(--radix-select-content-available-height))] min-w-48 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)] p-1 text-sm text-[var(--ink)] shadow-xl">
        <Select.Viewport>
          {active && <Option value="paragraph">{zh?'转为正文':'Convert to paragraph'}</Option>}
          {options.map(([key,name])=><Option key={key} value={key}>{name}</Option>)}
        </Select.Viewport>
      </Select.Content>
    </Select.Portal>
  </Select.Root>
}
