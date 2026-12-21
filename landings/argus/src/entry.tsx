import { createRoot } from 'react-dom/client'
import { PrismContext, type Prism } from './sdk'
import { ArgusHero } from './argus-hero'
import { ArgusScanDemo } from './argus-scan-demo'
import { ArgusEvidence } from './argus-evidence'
import { ArgusQuickstart } from './argus-quickstart'
import './utilities.css'

type Scene={kind:string;heading?:string;headingZh?:string;body?:string;bodyZh?:string}
type Options=Prism & {
  product:{name:string;scenes?:Scene[];url?:string;action?:string;actionZh?:string}
  sections?:(node:HTMLElement|null)=>void
  onError:(error:unknown)=>void
}

function Argus({options}:{options:Options}) {
  const {product,locale}=options
  const zh=locale.startsWith('zh')
  const scene=(kind:string)=>product.scenes?.find(item=>item.kind===kind)
  const heading=(kind:string)=>(zh && scene(kind)?.headingZh) || scene(kind)?.heading
  const body=(kind:string)=>(zh && scene(kind)?.bodyZh) || scene(kind)?.body
  return <PrismContext.Provider value={options}>
    <ArgusHero zh={zh} argus scan name={product.name} action={(zh && product.actionZh)||product.action}
      url={product.url || ''} heading={heading('radar') || (zh?'持续跟踪你关心的问题':'Track the questions that matter')}
      body={body('radar') || (zh?'从多个来源核实信息，持续关注变化。':'Check sources and follow changes over time.')}/>
    <div ref={options.sections}/>
    <ArgusScanDemo zh={zh} sampleQuestion={heading('research')} intro={body('research')} evidence/>
    <ArgusEvidence zh={zh}/>
    <ArgusQuickstart zh={zh}/>
  </PrismContext.Provider>
}

export function mount(container:HTMLElement,options:Options) {
  const root=createRoot(container,{onUncaughtError:options.onError})
  const update=(value:Options)=>root.render(<Argus options={value}/>)
  update(options)
  return {update,unmount:()=>root.unmount()}
}

if(document.currentScript) window.dispatchEvent(new CustomEvent('prism:landing',{
  detail:{script:document.currentScript,mount,api:1},
}))
