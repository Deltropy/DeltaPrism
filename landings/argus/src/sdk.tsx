import { createContext, useContext, useState, type ComponentProps } from 'react'
import { Check, Copy } from 'lucide-react'

export type Prism = {locale:string;resolvedTheme:string;navigate:(url:string)=>void}
export const PrismContext=createContext<Prism>({locale:'en',resolvedTheme:'light',navigate:url=>location.assign(url)})
export const usePrism=()=>useContext(PrismContext)
export const SITE_CONFIG={argusRepo:'https://github.com/Deltropy/DeltaArgus'}

export function ArticleLink({href, ...props}:ComponentProps<'a'>) {
  const {navigate}=usePrism()
  return <a {...props} href={href} onClick={event=>{
    if(!href || event.button!==0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    event.preventDefault()
    navigate(href)
  }}/>
}

export function AllProducts(){
  return <ArticleLink href="/products">← {usePrism().locale.startsWith('zh')?'全部产品':'All products'}</ArticleLink>
}

export function CodeSnippet({command}:{command:string}) {
  const [copied,setCopied]=useState(false)
  const zh=usePrism().locale.startsWith('zh')
  return <div className="relative my-5 rounded-2xl bg-[var(--panel)]">
    <pre className="m-0 overflow-x-auto py-4 pr-14 pl-5 font-mono text-[13.5px] leading-relaxed whitespace-pre-wrap break-all">{command}</pre>
    <button className="absolute top-3 right-4 cursor-pointer" aria-label={zh?'复制命令':'Copy command'} onClick={async()=>{
      await navigator.clipboard.writeText(command)
      setCopied(true)
      setTimeout(()=>setCopied(false),2000)
    }}>{copied?<Check size={18}/>:<Copy size={18}/>}</button>
  </div>
}
