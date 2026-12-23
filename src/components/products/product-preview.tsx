import { useState } from 'react'
import { Layers, ShieldCheck, Globe, Check, Fingerprint, KeyRound, CreditCard } from 'lucide-react'
import { useSite } from '../theme-provider'
import { PostCover } from '../news/post-cover'

export function ProductPreview({kind,onTeam}:{kind:'seed'|'prism';onTeam?:(index:number)=>void}) {
  const zh = useSite().locale.startsWith('zh')
  const [index, select] = useState(0)
  const seed = kind === 'seed'
  const options = seed ? (zh ? ['设计组','工程组'] : ['Design','Engineering'])
    : (zh ? ['柔雾','深海','晨光'] : ['Mist','Ocean','Sunrise'])
  const roles = zh ? ['管理员','成员','只读'] : ['Admin','Member','Viewer']
  const names = index ? ['Kai Chen','Olivia Park','Sam Lee'] : ['Maya Lin','Noah Park','Kai Chen']
  const Icon = seed ? Layers : Globe
  return <div className="product-preview">
    <div className="preview-toolbar">
      <Icon size={17} />
      <strong>{seed ? (zh ? '工作空间' : 'Workspace') : (zh ? '封面预览' : 'Cover preview')}</strong>
      <div role="group" aria-label={seed ? (zh?'团队':'Team') : (zh?'风格':'Style')}>
        {options.map((name,i)=><button key={i} aria-pressed={i===index} onClick={()=>{select(i);onTeam?.(i)}}>{name}</button>)}
      </div>
    </div>
    {seed ? <div className="seed-board">
      <aside>
        <strong><Layers size={17}/> {options[index]}</strong>
        {([[Fingerprint,'Identity'],[KeyRound,'SSO'],[CreditCard,'Billing']] as const).map(([Icon,name])=>
          <span key={String(name)}><Icon size={16}/> {String(name)}</span>)}
      </aside>
      <div className="seed-roster">
      <div><strong>{zh ? '成员' : 'Members'}</strong><ShieldCheck size={18}/></div>
      <div key={index} className="preview-change">
        {names.map((name,i)=><div className="seed-person" key={name}>
          <span>{name.split(' ').map(n=>n[0]).join('')}</span>{name}
          <small>{roles[i]}</small>
        </div>)}
      </div>
      <div><Check size={15}/>{zh ? '权限仅在当前工作空间内生效' : 'Roles apply to this workspace only'}</div>
    </div></div> : <div className="prism-spread">
      <PostCover key={index} post={{slug:'light',category:'product',coverStyle:(['mist','ocean','sunrise'] as const)[index]}}
        className="preview-change aspect-[1.85] w-full"/>
      <div><small>{zh?'产品更新':'Product update'}</small>
        <strong>{zh?'从笔记到发布，保留每一条链接':'From notes to publication, with every link intact'}</strong>
        <small>Deltropy</small>
      </div>
    </div>}
  </div>
}
