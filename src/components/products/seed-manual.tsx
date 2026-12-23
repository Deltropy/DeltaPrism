import { Check, Copy, FileText } from 'lucide-react'
import { useState } from 'react'

const path='/promo/deltaseed/AGENTS.md'

export function SeedManual({zh}:{zh:boolean}) {
  const [status,setStatus]=useState<'ready'|'loading'|'copied'|'failed'>('ready')
  async function copy(){
    setStatus('loading')
    try{
      const text=fetch(path).then(async response=>{
        const body=await response.text()
        if(!response.ok || !body.startsWith('# AGENTS.md')) throw Error()
        return body
      })
      if(typeof ClipboardItem!=='undefined' && navigator.clipboard?.write){
        await navigator.clipboard.write([new ClipboardItem({'text/plain':text.then(t=>new Blob([t],{type:'text/plain'}))})])
      } else {
        const body=await text
        await navigator.clipboard.writeText(body)
      }
      setStatus('copied')
      setTimeout(()=>setStatus('ready'),2400)
    } catch {setStatus('failed')}
  }
  return <div className="mt-5 flex flex-wrap items-center justify-center gap-4 text-sm">
    <button type="button" className="inline-flex cursor-pointer items-center gap-2 font-medium hover:underline"
      disabled={status==='loading'} onClick={copy} aria-live="polite">
      {status==='copied'?<Check size={15}/>:<Copy size={15}/>}
      {status==='copied'?(zh?'已复制':'Copied'):status==='loading'?'…':zh?'复制 AGENTS.md':'Copy AGENTS.md'}
    </button>
    <a className="inline-flex items-center gap-1 text-[var(--dim)] hover:underline" href={path} download="AGENTS.md">
      <FileText size={14}/>{zh?'下载':'Download'}
    </a>
    {status==='failed' && <span role="alert">{zh?'复制失败，请下载文件。':'Copy failed. Download the file instead.'}</span>}
  </div>
}
