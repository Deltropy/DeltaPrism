
import './hero.css'
import { ArticleLink as Link } from './sdk'
import { ArrowDown, ArrowUpRight } from 'lucide-react'
import { AllProducts } from './sdk'
import { SITE_CONFIG } from './sdk'
import { SiteLogo } from './site-logo'
import { useArgusCanvas } from './use-argus-canvas'

const signals = ['github', 'arxiv', 'reddit', 'official', 'scholar', 'x', 'wiki', 'hn']

export function ArgusHero({zh,argus,scan,heading,body,name,action,url}: {
  zh:boolean; argus:boolean; scan:boolean; heading?:string|null; body?:string|null
  name:string; action?:string|null; url:string
}) {
  const { heroRef, canvasRef } = useArgusCanvas()
  return <div id="top" className="argus-hero" ref={heroRef}>
    <div className="argus-links">
      {argus && <AllProducts />}
      {argus && <Link href="/developers/argus">{zh ? '开发者指南' : 'Developer guide'} →</Link>}
    </div>
    <div className="argus-intro">
      <h1 className="dp-display">{name}</h1>
      <p>{heading}</p>
      <div>{body}</div>
      <nav>
        {scan && <a href="#scan">{zh ? '观看调研演示' : 'See how it works'} <ArrowDown size={17}/></a>}
        {(url || argus) && <a href={url || SITE_CONFIG.argusRepo}>{action || (url ? (zh ? '了解更多' : 'Learn more') : 'GitHub')} <ArrowUpRight size={17}/></a>}
      </nav>
    </div>
    <div className="argus-radar" aria-hidden="true">
      <canvas ref={canvasRef}/>
      {signals.map(id => <span key={id} data-signal={id}><SiteLogo id={id}/></span>)}
    </div>
  </div>
}
