import { useSite } from '../theme-provider'
import { BookOpen, FileText, Folder, History, Layers, Search, Settings2, Star } from 'lucide-react'
import { useArgusCanvas } from '../../../landings/argus/src/use-argus-canvas'
import { SiteLogo } from '../../../landings/argus/src/site-logo'
import '../../../landings/argus/src/hero.css'
import './tile-art.css'

function Radar() {
  const {heroRef,canvasRef}=useArgusCanvas(useSite().resolvedTheme)
  return <div ref={heroRef} className="argus-radar">
    <canvas ref={canvasRef}/>
    {['github','arxiv','reddit','official','scholar','x','wiki','hn'].map(id=>
      <span key={id} data-signal={id}><SiteLogo id={id}/></span>)}
  </div>
}

function Studio({zh}:{zh:boolean}) {
  const t=(cn:string,en:string)=>zh?cn:en
  return <div className="tile-window">
    <div className="tile-bar"><i/>DeltaRAG Studio<Settings2/></div>
    <div className="tile-workbench">
      <div>
        <b><BookOpen/>{t('知识库','Library')}</b>
        <span><Star/>{t('收藏','Favorites')}</span>
        <span><History/>{t('历史记录','History')}</span>
        <span><Folder/>{t('项目文档','Projects')}</span>
      </div>
      <div>
        <b><Search/>{t('搜索文档','Search documents')}</b>
        {['Handbook.pdf','Design notes.md','Roadmap.pdf','Research.pdf'].map(name=>
          <span key={name}><FileText/>{name}</span>)}
      </div>
      <div>
        <span>Handbook.pdf　 /　 {t('第 18 页','Page 18')}</span>
        <strong>{t('版本对比','Revision history')}</strong>
        <p>{t('项目申请的截止日期为','Applications close on ')}<del>{t('5 月 1 日','May 1')}</del> <mark>{t('6 月 1 日','June 1')}</mark>{zh?'。':'.'}</p>
        <div className="tile-lines"/>
      </div>
    </div>
  </div>
}

export function TileArt({slug,cover,zh}:{slug:string;cover:string;zh:boolean}) {
  if(cover) return <img className="tile-image" src={cover} alt=""/>
  if(slug==='deltarag') return <Studio zh={zh}/>
  if(slug==='argus') return <Radar/>
  if(slug==='cli') return <div className="tile-terminal">
    <div className="tile-bar"><i/>Terminal</div>
    <p><b>❯</b> deltarag sync ./docs</p>
    <p>✓ 24 {zh?'份文档已同步':'documents indexed'}</p>
    <p><b>❯</b> deltarag search "timeout"</p>
    <p>↳ config.md · § 3.2</p><p><b>❯</b> ▋</p>
  </div>
  if(slug==='deltaseed') return <div className="tile-stack">{[0,1,2].map(n=><div key={n}>{n===2 && <Layers/>}</div>)}</div>
  return <div className="tile-spectrum">{Array.from({length:13},(_,i)=>
    <i key={i} style={{transform:'translateY('+Math.sin(i*.48)*23+'%) rotate(24deg)',background:
      'linear-gradient(145deg,#fff9,hsl('+(182+i*10)+' 80% 66% / .78) 44%,hsl('+(230+i*10)+' 95% 55% / .9) 72%,#ffffff66)'}}/>)}</div>
}
