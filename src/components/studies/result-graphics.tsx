'use client'

import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'
import { useSite } from '../theme-provider'
import type { StudyMetric } from '@/lib/content/studies-meta'

export function ResultBars({metrics}:{metrics:StudyMetric[]}){
  const {locale}=useSite()
  const reduced=useReducedMotion()
  return <div className="my-4 space-y-2 tabular-nums" data-result-bars="">
    {metrics.map((m,i)=><div key={i} className="rounded-xl bg-[var(--panel)] p-4">
      <div className="flex items-baseline justify-between gap-3">
        <span>{m.label}</span>
        <b className="whitespace-nowrap font-semibold">{m.value.toLocaleString(locale,{maximumFractionDigits:3})}{m.suffix}</b>
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[var(--surface)]" aria-hidden="true">
        <motion.div initial={{scaleX:0}} whileInView={{scaleX:1}} viewport={{once:true,amount:.4}}
          transition={reduced?{duration:0}:{duration:.75,delay:Math.min(i,8)*.09,ease:[.2,.7,.25,1]}}
          className="h-full origin-left rounded-full bg-[var(--accent)]"
          style={{width:Math.max(0,Math.min(100,100*m.value/(m.max||1)))+'%'}}/>
      </div>
    </div>)}
  </div>
}

export function ResultRows({children}:{children:ReactNode}){
  const reduced=useReducedMotion()
  return <motion.tbody initial="pending" whileInView="visible" viewport={{once:true}}
    variants={{pending:{},visible:{transition:{staggerChildren:reduced?0:.045}}}}>
    {children}
  </motion.tbody>
}

export function ResultRow({children}:{children:ReactNode}){
  const reduced=useReducedMotion()
  return <motion.tr className="hover:bg-[var(--panel)]"
    variants={{pending:{opacity:reduced?1:.72,y:reduced?0:6},visible:{opacity:1,y:0}}}
    transition={{duration:reduced?0:.36}}>{children}</motion.tr>
}

export function MarkdownMetrics({source}:{source:string}){
  const zh=useSite().locale.startsWith('zh')
  try{
    const rows:unknown=JSON.parse(source)
    if(!Array.isArray(rows)||!rows.length||rows.length>100)throw Error()
    const metrics=rows.map(row=>{
      const {label,value,max=100,suffix=''}=row
      if(typeof label!=='string'||!label.trim()||typeof suffix!=='string'||!Number.isFinite(value)||
        !Number.isFinite(max)||max<=0||value<0||value>max)throw Error()
      return {label,value,max,suffix}
    })
    return <ResultBars metrics={metrics}/>
  }catch{
    return <div><small role="alert">{zh?'请检查指标名称、数值和上限。':'Check metric labels, values and upper bounds.'}</small><pre>{source}</pre></div>
  }
}
