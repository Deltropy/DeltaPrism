import * as Dialog from '@radix-ui/react-dialog'
import { useRef, useState } from 'react'
import { Download, Expand, Minus, Plus, Scan, X } from 'lucide-react'

const origin = {scale:1, x:0, y:0}

export function DiagramViewer({src,alt,zh}:{src:string;alt:string;zh:boolean}) {
  const [view,setView] = useState(origin)
  const drag = useRef<{id:number;x:number;y:number} | null>(null)
  function zoom(factor:number, x=0, y=0) {
    setView(v=>{
      const scale = Math.max(.25, Math.min(12,v.scale*factor))
      return {scale,x:x+(v.x-x)*scale/v.scale,y:y+(v.y-y)*scale/v.scale}
    })
  }
  return <Dialog.Root onOpenChange={()=>{setView(origin);drag.current=null}}>
    <Dialog.Trigger className="group relative my-6 block w-full cursor-zoom-in rounded-xl border border-[var(--line)] p-4"
      aria-label={zh?'全屏查看图表':'View diagram fullscreen'}>
      <img data-no-lightbox="true" className="dp-diagram" src={src} alt={alt}/>
      <Expand size={18} className="absolute right-3 top-3 opacity-60 group-hover:opacity-100"/>
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-[150] bg-[var(--surface)]"/>
      <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[151] flex flex-col bg-[var(--surface)] text-[var(--ink)]">
        <Dialog.Title className="sr-only">{alt}</Dialog.Title>
        <div className="dp-zoom-tools">
          <button aria-label={zh?'缩小':'Zoom out'} onClick={()=>zoom(.8)}><Minus/></button>
          <output className="w-14 text-center text-sm tabular-nums">{Math.round(view.scale*100)}%</output>
          <button aria-label={zh?'放大':'Zoom in'} onClick={()=>zoom(1.25)}><Plus/></button>
          <button aria-label={zh?'适应窗口':'Fit diagram'} onClick={()=>setView(origin)}><Scan/></button>
          <a href={src} download="diagram.svg" aria-label={zh?'下载 SVG':'Download SVG'}><Download/></a>
          <Dialog.Close aria-label={zh?'关闭':'Close'}><X/></Dialog.Close>
        </div>
        <div className="min-h-0 flex-1 touch-none cursor-grab overflow-hidden active:cursor-grabbing"
          onWheel={e=>{
            const r=e.currentTarget.getBoundingClientRect()
            zoom(Math.exp(-e.deltaY*.002),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)
          }}
          onPointerDown={e=>{
            if (!e.isPrimary) return
            e.currentTarget.setPointerCapture(e.pointerId)
            drag.current={id:e.pointerId,x:e.clientX-view.x,y:e.clientY-view.y}
          }}
          onLostPointerCapture={()=>{drag.current=null}}
          onPointerMove={e=>{
            const d=drag.current
            if (d?.id===e.pointerId) setView({...view,x:e.clientX-d.x,y:e.clientY-d.y})
          }}>
          <img alt={alt} src={src} draggable={false} className="pointer-events-none h-full w-full object-contain p-6 select-none"
            style={{transform:`translate(${view.x}px,${view.y}px) scale(${view.scale})`}}/>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}
