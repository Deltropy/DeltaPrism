import { useState } from 'react'
import { Check, Copy, Terminal } from 'lucide-react'

const install='pip install deltarag'

export function CliPreview({zh}:{zh:boolean}) {
  const [revision,setRevision]=useState(2)
  const [copied,setCopied]=useState(false)
  const [failed,setFailed]=useState(false)
  async function copy(){
    try{
      await navigator.clipboard.writeText(install)
      setCopied(true)
      setFailed(false)
      setTimeout(()=>setCopied(false),1800)
    } catch {setFailed(true)}
  }
  return <div className="cli-preview">
    <div className="flex items-center gap-3 border-b border-white/10 px-5 py-3 text-xs text-slate-300">
      <Terminal size={16}/> ~/docs
      <span className="ml-auto">lease.md</span>
      {[1,2].map(n=><button type="button" key={n} aria-pressed={revision===n} onClick={()=>setRevision(n)}
        className="cursor-pointer rounded-md px-3 py-1.5 hover:bg-white/10 aria-pressed:bg-cyan-100 aria-pressed:text-slate-950">v{n}</button>)}
    </div>
    <div className="space-y-4 p-5 sm:p-8">
      <p className="flex items-center gap-3"><span className="text-teal-300">$</span>{install}
        <button type="button" onClick={copy} className="cursor-pointer rounded p-1.5 hover:bg-white/15" aria-label={zh?'复制安装命令':'Copy install command'}>
          {copied?<Check size={16}/>:<Copy size={16}/>}
        </button>
        {failed && <small>{zh?'请手动复制':'Copy manually'}</small>}
      </p>
      <p><span className="text-teal-300">$ </span>deltarag search <span className="text-sky-200">"lease timeout"</span> --kb notes</p>
      <div key={revision} aria-live="polite" className="preview-change border-l-2 border-teal-300 pl-4">
        <small className="text-slate-400">{zh?'示例结果':'Sample result'} · lease.md · v{revision}</small>
        <p className="mt-1">The lease timeout is <strong className="text-teal-200">{revision===1?30:60} seconds</strong>.</p>
      </div>
    </div>
  </div>
}
