import { useSite } from '../theme-provider'
import { BookOpen, FileText, Folder, History, KeyRound, Users, ShieldCheck, Search, Settings2, Star } from 'lucide-react'
import { useArgusCanvas } from '../../../landings/argus/src/use-argus-canvas'
import { SiteLogo } from '../../../landings/argus/src/site-logo'
import '../../../landings/argus/src/hero.css'
import './tile-art.css'
import './tile-motion.css'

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
    <p><b>❯</b> <span>deltarag sync ./docs</span></p>
    <p>✓ 24 {zh?'份文档已同步':'documents indexed'}</p>
    <p><b>❯</b> <span>deltarag search "timeout"</span></p>
    <p>↳ config.md · § 3.2</p><p><b>❯</b> ▋</p>
  </div>
  if(slug==='deltaseed') return <div className="tile-stack">{[KeyRound,Users,ShieldCheck].map((Icon,n)=><div key={n}><Icon/></div>)}</div>
  return <div className="tile-spectrum">{Array.from({length:13},(_,i)=><i key={i}/>)}</div>
}
