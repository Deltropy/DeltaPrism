'use client'

import * as Dialog from '@radix-ui/react-dialog'
import { Expand, X, ArrowUpRight, ArrowLeftRight } from 'lucide-react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useRef, useState } from 'react'
import { useStory } from '../landing/use-story'
import './prism-showcase.css'

const image=(name:string)=>'/promo/deltaprism/ui/'+name+'.webp'

function Screen({name,title,priority=false}:{name:string;title:string;priority?:boolean}) {
  return <Dialog.Root>
    <Dialog.Trigger className="prism-shot" aria-label={title}>
      <img src={image(name)} width={1440} height={940} alt={title} loading={priority?'eager':'lazy'}/>
      <Expand size={18} aria-hidden="true"/>
    </Dialog.Trigger>
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-[160] bg-black/80 backdrop-blur-md"/>
      <Dialog.Content aria-describedby={undefined} className="fixed inset-0 z-[161] grid place-items-center overflow-auto p-3 outline-none">
        <Dialog.Title className="sr-only">{title}</Dialog.Title>
        <img src={image(name)} alt={title} className="max-h-[95dvh] w-full rounded-lg object-contain"/>
        <Dialog.Close className="absolute right-4 top-4 cursor-pointer rounded-full bg-black/75 p-3 text-white" aria-label="Close"><X size={18}/></Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>
}

export function PrismStage({zh}:{zh:boolean}){
  const ref=useRef<HTMLDivElement>(null)
  const reduced=useReducedMotion()
  const {scrollYProgress:p}=useScroll({target:ref,offset:['start end','center center']})
  const angle=useTransform(p,[0,1],[14,0])
  const scale=useTransform(p,[0,1],[.87,1])
  return <div ref={ref} className="prism-stage">
    <div className="prism-light" aria-hidden="true">
      {['#ff7053','#ffbd5a','#ffe996','#66d8b7','#5bd5ff','#5278ff','#bb7fff'].map((color,i)=>
        <i key={color} style={{background:color,rotate:(i-3)*6+'deg',animationDelay:(-i*.6).toFixed(1)+'s'}}/>)}
    </div>
    <motion.div style={reduced?{}:{rotateX:angle,scale}}>
      <Screen name="overview" title={zh?'放大查看 Console 概览':'Explore the Console dashboard'} priority/>
    </motion.div>
  </div>
}

const chapters=[
  ['editor','写作','Write','在一栏里写完、排好','Write and format in one column',
    '直接在正文里排版，插入表格、指标图和 Mermaid 流程图。中英文稿各自保存，需要检查公式时再切到 Markdown。',
    'Format a draft, add a table, animate a chart or sketch a Mermaid diagram. Switch between English and Chinese editions and drop into Markdown for the details.'],
  ['products','产品','Launch','让产品页按自己的节奏上线','Give each product a release date',
    '调整产品顺序，预览首页样式。独立构建的落地页可以先看草稿，再定时切换。改版不合适，还能恢复旧版本。',
    'Reorder the catalog and preview homepage layouts. Review a standalone build, schedule the switch and roll back a single product if needed.'],
  ['article','阅读','Read','读到哪一节，就从哪里继续','Keep the reader oriented',
    '目录跟随阅读位置，图片可以放大，引用与反向链接把相关实验串起来。长文归入系列，短消息发到动态。',
    'Follow a live outline, enlarge a figure and trace references in both directions. Group long reads into a series and post short updates to Moments.'],
  ['integrations','连接','Connect','让工具参与发布','Connect your publishing tools',
    '从 Obsidian 同步笔记，预览导入差异。用 MCP 管理内容，通过 Webhook 通知其他服务。订阅邮件由编辑单独确认。',
    'Review changes from an Obsidian vault, manage content through MCP and notify services with webhooks. Editors choose when to email subscribers.'],
] as const

export function PrismWalkthrough({zh}:{zh:boolean}){
  const {track,stage,trackStyle,stageStyle,step,choose}=useStory(chapters.length)
  const row=chapters[step]
  const reduced=useReducedMotion()
  return <section className="prism-walk" ref={track} style={trackStyle}>
    <div ref={stage} style={stageStyle} className="prism-walk-inner">
      <div>
        <div className="flex items-center gap-3 font-mono text-xs text-[var(--dim)]">
          0{step+1} / 04
          <span className="h-px flex-1 bg-[var(--line)]"><motion.i className="block h-px origin-left bg-[var(--accent)]"
            animate={{scaleX:(step+1)/4}} transition={{duration:reduced?0:.45}}/></span>
        </div>
        <div className="my-6 flex flex-wrap gap-1">
          {chapters.map((item,i)=><button type="button" key={item[0]} aria-pressed={i===step} onClick={()=>choose(i)}
            className="min-h-10 cursor-pointer rounded-full px-3 text-sm hover:bg-[var(--panel)] aria-pressed:bg-[var(--ink)] aria-pressed:text-[var(--surface)]">
            {item[zh?1:2]}
          </button>)}
        </div>
        <div className="grid" aria-live="polite">
          {chapters.map((item,i)=><motion.div key={item[0]} aria-hidden={i!==step}
            className="col-start-1 row-start-1" initial={false}
            animate={{opacity:i===step?1:0,y:i===step||reduced?0:12}}
            style={{pointerEvents:i===step?'auto':'none'}} transition={{duration:reduced?0:.35}}>
            <h2 className="dp-display text-[clamp(28px,3.5vw,56px)] leading-[1.13]">{item[zh?3:4]}</h2>
            <p className="mt-4 leading-relaxed text-[var(--dim)]">{item[zh?5:6]}</p>
          </motion.div>)}
        </div>
      </div>
      <motion.div key={row[0]} initial={reduced?false:{opacity:.4,x:25,rotateY:-5}}
        animate={{opacity:1,x:0,rotateY:0}} transition={{duration:.48,ease:'easeOut'}}>
        <Screen name={row[0]} title={row[zh?3:4]}/>
      </motion.div>
    </div>
  </section>
}

export function PrismLayouts({zh}:{zh:boolean}){
  const [cut,setCut]=useState(48)
  return <section className="prism-layouts">
    <h2 className="dp-display">{zh?'同一份产品，两种首页':'One catalog. Two homepages.'}</h2>
    <p>{zh?'拖动分界线，对比经典深海和简约平铺。切换样式会保留产品顺序、链接与介绍。':'Drag to compare Ocean Doorway and Minimal Tiles. Both layouts use the same order, links and product copy.'}</p>
    <div className="prism-compare">
      <img src={image('tiles')} loading="lazy" alt={zh?'简约平铺':'Minimal Tiles'}/>
      <img src={image('classic')} loading="lazy" alt={zh?'深海门扉':'Ocean Doorway'} style={{clipPath:'inset(0 '+(100-cut)+'% 0 0)'}}/>
      <span style={{left:cut+'%'}}><ArrowLeftRight size={20}/></span>
      <input type="range" min={0} max={100} value={cut} onChange={e=>setCut(Number(e.target.value))}
        aria-label={zh?'对比首页样式':'Compare homepage layouts'}/>
    </div>
    <div className="mt-5 flex justify-between text-sm">
      {['classic','tiles'].map((kind,i)=><a href={'/?homeStyle='+kind} key={kind} className="flex items-center gap-1 hover:underline">
        {(zh?['查看深海门扉','查看简约平铺']:['Open Ocean Doorway','Open Minimal Tiles'])[i]}<ArrowUpRight size={15}/>
      </a>)}
    </div>
  </section>
}

export function PrismLibrary({zh}:{zh:boolean}){
  return <section className="prism-library">
    {([
      ['login','从一个账号开始','Start with an account','分开管理员、编辑和成员的权限。可按需启用注册、邀请码和审批流程。','Separate administrators, editors and members. Turn on sign-up, invitations or approval as needed.'],
      ['library','管理站点的每一部分','Manage the whole site','页面、实验、公告和团队名录集中管理。编辑多语言字段、检查历史版本，保留原始记录。','Edit pages, studies, announcements and team profiles. Review translations and compare saved revisions.'],
      ['posts','整理积累下来的文章','Organize the archive','按分类、状态和关键词查找文章。批量调整发布状态，给同一主题的文章编排顺序。','Find posts by category, status and keyword. Update publication status in batches or put a series in order.'],
    ] as const).map(([name,cn,en,a,b],i)=><motion.div key={name}
      initial={{opacity:.75}} whileInView={{opacity:1}} viewport={{once:true}} transition={{delay:i*.08}}>
      <Screen name={name} title={zh?cn:en}/>
      <h3>{zh?cn:en}</h3><p>{zh?a:b}</p>
    </motion.div>)}
  </section>
}
