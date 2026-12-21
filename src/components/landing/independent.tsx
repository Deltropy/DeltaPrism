'use client'
import { useEffect,useRef,useState,type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CustomSections } from '../custom-sections'
import { useSite } from '../theme-provider'
import { useOptions } from '../site-options'
import { useArticleNavigation } from '../news/article-link'
import { isAdminLink } from '@/lib/admin-links'
import { safeProductLink,type Product } from '@/lib/products'
import type { Version } from '@/lib/landing/state'

type Options={sections:(node:HTMLElement|null)=>void;locale:string;resolvedTheme:string;product:Product;navigate:(url:string)=>void;onError:()=>void}
type Instance={update:(options:Options)=>void;unmount:()=>void}
type Registration={script:HTMLScriptElement;api:number;mount:(node:HTMLElement,options:Options)=>Instance}

export function IndependentLanding({release,product,preview,children}:{
  release:Version;product:Product;preview?:boolean;children?:ReactNode
}){
  const {locale,resolvedTheme}=useSite()
  const {navigate,indicator}=useArticleNavigation()
  const {s}=useOptions()
  const [state,setState]=useState<'loading'|'ready'|'failed'>('loading')
  const [slot,sections]=useState<HTMLElement|null>(null)
  const container=useRef<HTMLDivElement>(null)
  const instance=useRef<Instance|null>(null)
  const options=useRef<Options|null>(null)
  const failed=state==='failed'
  useEffect(()=>{
    const url=product.url && s.hideAdminEntry && isAdminLink(product.url)?'':safeProductLink(product.url)
    options.current={sections,product:{...product,url},locale,resolvedTheme,navigate,onError:()=>setState('failed')}
    try { instance.current?.update(options.current) } catch {setState('failed')}
  },[locale,resolvedTheme,product,navigate,s.hideAdminEntry])

  useEffect(()=>{
    if(!container.current || failed || release.externalUrl) return
    const node=document.createElement('div')
    container.current.append(node)
    const style=document.createElement('link')
    const script=document.createElement('script')
    let disposed=false
    const fail=()=>{if(!disposed) setState('failed')}
    const timeout=setTimeout(fail,15000)
    function register(event:Event){
      const detail=(event as CustomEvent<Registration>).detail
      if(detail?.script!==script || detail.api!==1 || instance.current || disposed) return
      try {instance.current=detail.mount(node,{...options.current!,onError:fail})} catch {fail()}
    }
    window.addEventListener('prism:landing',register)
    script.src='/api/landings/'+release.id+'/page.js'
    script.onerror=style.onerror=fail
    script.onload=()=>{
      if(disposed) return
      clearTimeout(timeout)
      if(!instance.current) fail()
      else setState('ready')
    }
    style.rel='stylesheet'
    style.href='/api/landings/'+release.id+'/page.css'
    style.onload=()=>{if(!disposed) document.head.append(script)}
    document.head.append(style)
    return ()=>{
      disposed=true
      clearTimeout(timeout)
      window.removeEventListener('prism:landing',register)
      style.remove()
      script.remove()
      node.remove()
      const mounted=instance.current
      instance.current=null
      queueMicrotask(()=>mounted?.unmount())
    }
  },[release.id,release.externalUrl,failed])
  if(failed) return preview?<p role="alert" className="p-32">加载失败 / Failed to load {release.version}</p>:children
  return <main className="overflow-x-clip" data-landing-version={release.version}>
    {release.externalUrl ? <iframe title={product.name} src={release.externalUrl} sandbox="allow-scripts"
      referrerPolicy="no-referrer" className="h-screen w-full border-0"/> : <>
      {state==='loading' && <div role="status" className="grid min-h-screen animate-pulse place-items-center">{product.name} …</div>}
      <div ref={container}/>{indicator}
      {slot && createPortal(<CustomSections target={product.slug}/>,slot)}
    </>}
  </main>
}
