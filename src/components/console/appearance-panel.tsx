import { ArrowDown,ArrowUp,Lock,Save } from 'lucide-react'
import { appearance,fonts,homeOrder,palettes,type Appearance,type Block } from '@/lib/appearance'
import { Card,CardContent,CardHeader,CardTitle } from '../ui/card'
import { Button } from '../ui/button'

type Props={
  zh:boolean;preset:boolean;site:Record<string,unknown>;saving:boolean
  change:(key:string,value:unknown)=>void;save:()=>void
}
export function AppearancePanel({zh,preset,site,saving,change,save}:Props){
  const t=(cn:string,en:string)=>zh?cn:en
  const look=appearance(site.appearance)
  const update=(patch:Partial<Appearance>)=>change('appearance',{...look,...patch})
  const style=site.homeStyle==='tiles'?'tiles':'classic'
  const ocean=preset && style==='classic'
  const order=homeOrder(look,style,ocean)
  const labels:Record<Block,string>={
    brand:t('品牌介绍','Brand'),news:t('最新文章','Latest posts'),products:t('产品','Products'),
    research:t('研究','Research'),subscribe:t('订阅','Subscribe'),
  }
  const visible=order.filter(k=>preset || k!=='research' && (k!=='products'||style==='tiles'))
  const enabled=(key:Block)=>site['show'+key[0].toUpperCase()+key.slice(1)]!==false
  const move=(i:number,d:number)=>{
    const a=order.indexOf(visible[i]),b=order.indexOf(visible[i+d])
    if(a<0||b<0||ocean && Math.min(a,b)===0)return
    const next=[...order]
    next[a]=order[b];next[b]=order[a]
    update({[style]:next})
  }
  const typeNames={
    brand:t('品牌默认','Default'),modern:t('现代黑体','Modern sans'),
    editorial:t('宋体标题','Editorial serif'),technical:t('等宽标题','Monospace'),
  }
  const choice='rounded-lg border border-[var(--line)] px-3 py-2 text-xs transition-colors aria-pressed:border-[var(--accent)] aria-pressed:bg-[var(--accent)]/10 hover:bg-[var(--c-muted)]'
  const light=String(site.lightAccent||'#1659bc')
  const dark=String(site.darkAccent||'#95c2ff')
  return <Card>
    <CardHeader><CardTitle>{t('外观与布局','Appearance & layout')}</CardTitle></CardHeader>
    <CardContent className="space-y-5">
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(['brand','modern','editorial','technical'] as const).map(key=>
              <button key={key} type="button" className={choice+' text-left'} aria-pressed={look.font===key} onClick={()=>update({font:key})}>
                <span aria-hidden className="mb-1 block text-xl" style={{fontFamily:fonts[key].title}}>Aa 字</span>{typeNames[key]}
              </button>)}
          </div>
          <div className="flex flex-wrap gap-2">
            {palettes.map(([cn,en,l,d])=><button type="button" key={en} className={choice+' flex items-center gap-1'}
              aria-pressed={light===l && dark===d} onClick={()=>{change('lightAccent',l);change('darkAccent',d)}}>
              <span className="size-4 rounded-full" style={{background:'linear-gradient(115deg,'+l+' 50%,'+d+' 50%)'}}/>{t(cn,en)}
            </button>)}
          </div>
          {(['header','footer'] as const).map(k=><div key={k} className="flex flex-wrap items-center gap-2 text-xs">
            <span className="mr-auto">{k==='header'?t('页眉','Header'):t('页脚','Footer')}</span>
            {(k==='header'?[['auto',t('自适应','Adaptive')],['solid',t('纯色','Solid')]]:
              [['full',t('标准','Standard')],['compact',t('紧凑','Compact')]]).map(([v,label])=>
                <button key={v} type="button" className={choice} aria-pressed={look[k]===v} onClick={()=>update({[k]:v})}>{label}</button>)}
          </div>)}
        </div>
        <div className="min-w-0 space-y-3">
          <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-[var(--line)]">
            {[light,dark].map((color,i)=><div key={i} style={{background:i?'#171a22':'white',color:i?'white':'#171a22',fontFamily:fonts[look.font].body}} className="min-w-0 p-4">
              <div className="mb-3 flex items-center gap-1 rounded px-1.5 py-2 text-[10px]" style={{background:look.header==='solid'?'transparent':color+'18'}}>
                <span className="size-2 rounded-full" style={{background:color}}/>{i?t('深色','Dark'):t('浅色','Light')}
              </div>
              <div className="truncate text-lg font-semibold" style={{fontFamily:fonts[look.font].title}}>{String(site.organization||'DeltaPrism')}</div>
              <div className="my-1 truncate text-xs" style={{color}}>{visible.filter(enabled).map(k=>labels[k]).join(' · ')}</div>
              <div className="mt-4 border-t border-current opacity-30" style={{height:look.footer==='full'?18:4}}/>
            </div>)}
          </div>
          <div className="flex items-center justify-between text-xs">
            {style==='tiles'?t('简约平铺','Minimal tiles'):t('经典首页','Classic')}
            <button type="button" className="underline" onClick={()=>update({[style]:appearance({})[style]})}>{t('恢复默认顺序','Reset order')}</button>
          </div>
          <ol className="space-y-1">
            {visible.map((key,i)=><li key={key} className="flex items-center gap-2 rounded-lg bg-[var(--c-muted)] px-3 py-1 text-xs">
              <span className="text-[var(--c-fg-muted)]">{i+1}</span>
              <span className="mr-auto">{labels[key]} {!enabled(key)&&t(' · 已隐藏',' · Hidden')}</span>
              {ocean&&i===0?<Lock size={13} className="m-2"/>:[-1,1].map(d=>
                <Button type="button" size="sm" variant="ghost" key={d} disabled={i+d<(ocean?1:0)||i+d>=visible.length}
                  aria-label={(d<0?t('上移','Move up '):t('下移','Move down '))+labels[key]} onClick={()=>move(i,d)}>
                  {d<0?<ArrowUp size={14}/>:<ArrowDown size={14}/>}
                </Button>)}
            </li>)}
          </ol>
        </div>
      </div>
      <div className="flex justify-end"><Button size="sm" disabled={saving} onClick={save}><Save size={14}/>{t('保存站点设置','Save site settings')}</Button></div>
    </CardContent>
  </Card>
}
