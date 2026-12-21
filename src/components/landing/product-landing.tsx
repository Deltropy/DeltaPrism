'use client'
import { Fragment, useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { useSite } from '../theme-provider'
import { useOptions } from '../site-options'
import { isAdminLink } from '@/lib/admin-links'
import { type Product, type Scene, safeProductLink } from '@/lib/products'
import { ArgusHero } from '../../../landings/argus/src/argus-hero'
import { ArgusScanDemo } from '../../../landings/argus/src/argus-scan-demo'
import { ArgusEvidence } from '../../../landings/argus/src/argus-evidence'
import { ArgusQuickstart } from '../../../landings/argus/src/argus-quickstart'
import { PrismContext } from '../../../landings/argus/src/sdk'
import { useArticleNavigation } from '../news/article-link'
import { CustomSections } from '../custom-sections'

function ScrollScene({children}: {children:React.ReactNode}) {
  const ref = useRef<HTMLDivElement>(null)
  const {scrollYProgress} = useScroll({target:ref,offset:['start end','end start']})
  const scale = useTransform(scrollYProgress,[0,.48,1],[.72,1,1.14])
  const opacity = useTransform(scrollYProgress,[0,.37,.69,1],[0,1,1,0])
  const reduced = useReducedMotion()
  if (reduced) return children
  return <div ref={ref} className="relative min-h-[175svh]">
    <motion.div style={{scale,opacity}} className="sticky top-0 grid min-h-screen items-center">{children}</motion.div>
  </div>
}

export function Landing({product,preset,children}:{product:Product;preset:boolean;children?:React.ReactNode}) {
  const {locale,resolvedTheme}=useSite()
  const {navigate,indicator}=useArticleNavigation()
  const zh = locale.startsWith('zh')
  const {s} = useOptions()
  const link = (url?:string|null) => url && s.hideAdminEntry && isAdminLink(url) ? '' : safeProductLink(url)
  const scenes: Scene[] = product.scenes?.length ? product.scenes : [{kind:'hero',heading:product.name}]
  const argus = preset && product.slug==='argus'
  const scan = scenes.some(x=>x.kind==='research')
  const evidence = scenes.some(x=>x.kind==='evidence')
  const summary = (zh && product.summaryZh) || product.summary
  const action = (zh && product.actionZh) || product.action
  function render(scene:Scene,i:number) {
    const heading = (zh && scene.headingZh) || scene.heading || scene.headingZh
    const body = (zh && scene.bodyZh) || scene.body || scene.bodyZh
    if(scene.kind==='native') return children
    if(scene.kind==='radar') return <>
      <ArgusHero {...{zh,argus,scan,heading,body:body||summary,name:product.name,action,url:link(product.url)}}/>
      {argus && <CustomSections target="argus"/>}
    </>
    if(scene.kind==='research' && preset) return <ArgusScanDemo zh={zh} sampleQuestion={heading} intro={body} evidence={evidence}/>
    if(scene.kind==='evidence' && preset) return <ArgusEvidence zh={zh}/>
    if(scene.kind==='setup' && preset) return <ArgusQuickstart zh={zh}/>
    const hero = scene.kind==='hero'
    const Title = i===0 ? 'h1' : 'h2'
    const href = link(scene.href || (hero ? product.url : null))
    const label = (zh && scene.labelZh) || scene.label || (hero && action) || href
    const image = link(scene.image)
    const section = <section className="mx-auto w-[min(90%,960px)] py-20 text-center [overflow-wrap:anywhere]">
      {hero && heading!==product.name && <small className="text-[var(--accent)]">{product.name}</small>}
      <Title className="dp-display my-6 text-[clamp(32px,5vw,76px)]">{heading || product.name}</Title>
      <p className="mx-auto max-w-3xl whitespace-pre-line text-xl leading-relaxed text-[var(--dim)]">{body || (hero && summary)}</p>
      {image && <img src={image} alt={heading||''} className="mx-auto my-6 max-h-[50svh] rounded-xl"/>}
      {href && <a className="mt-8 inline-block rounded-full bg-[var(--ink)] px-6 py-3 text-[var(--surface)]" href={href}>{label} ↗</a>}
    </section>
    return scene.kind==='story' ? <ScrollScene>{section}</ScrollScene> : section
  }
  return <PrismContext.Provider value={{locale,resolvedTheme,navigate}}>{indicator}<main className="overflow-x-clip">
    {scenes.map((scene,i)=><Fragment key={scene.id || i}>{render(scene,i)}</Fragment>)}
    <div id="landing-end"/>
  </main></PrismContext.Provider>
}
