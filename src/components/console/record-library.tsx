'use client'
import { ArrowUpRight, Database, Plus } from 'lucide-react'
import { useSite } from '../theme-provider'
import { VaultManager } from './fields/vault-manager'

const groups=[
  ['内容与发布','Publishing',[
    ['pages','页面','Pages'],['studies','实验报告','Studies'],['announcements','首页公告','Announcements'],
    ['posts','文章与历史版本','Articles & revisions'],['moments','动态','Moments'],['media','媒体与附件','Media & files'],
    ['links','友情链接','Partner links'],['landing-releases','独立落地页版本','Landing releases',true],
  ]],
  ['人员与分发','People & delivery',[
    ['members','团队成员','Members'],['subscribers','订阅者','Subscribers'],['users','账号与角色','Users & roles'],
    ['webhooks','事件通知','Webhooks'],['redirects','重定向','Redirects'],
  ]],
  ['配置与账号','Configuration',[
    ['globals/site-settings','站点、导航与自定义区块','Site, navigation & sections'],
    ['globals/mail-settings','邮件与 SMTP','Mail & SMTP',true],['account','个人账号与 API 密钥','Account & API keys'],
  ]],
] as const

export function RecordLibrary({admin}:{admin:boolean}){
  const zh=useSite().locale.startsWith('zh')
  return <div className="space-y-8">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-xl font-semibold"><Database size={20}/>{zh?'内容与批量管理':'Library & bulk'}</h2>
      <VaultManager/>
    </header>
    {groups.map(([cn,en,items])=><section key={en}>
      <h3 className="mb-3 text-sm font-medium text-[var(--dim)]">{zh?cn:en}</h3>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {items.map(item=>{
          const [path,cn,en]=item
          if(!admin && (item.length===4 || ['members','users','webhooks','redirects'].includes(path)))return null
          const collection=!path.includes('/') && path!=='account'
          const href=collection?'/console/library/'+path:'/console/fields/'+path
          return <div key={path} className="flex items-center rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 hover:border-[var(--accent)]">
            <a href={href} className="flex min-h-16 flex-1 items-center gap-2 text-sm font-medium">
              {zh?cn:en}<ArrowUpRight size={14} className="text-[var(--dim)]"/>
            </a>
            {collection && path!=='landing-releases' &&
              <a href={path==='posts'?'/console/posts/new':path==='moments'?'/console/moments':path==='media'?'/console/media':'/console/fields/collections/'+path+'/create'} className="rounded-md p-2 hover:bg-[var(--panel)]" aria-label={zh?'新建'+cn:'Create · '+en}><Plus size={16}/></a>}
          </div>
        })}
      </div>
    </section>)}
    <nav aria-label={zh?'订阅源和站点地图':'Feeds and sitemap'} className="flex flex-wrap gap-5 text-sm">
      {[['/rss.xml','RSS'],['/atom.xml','Atom'],['/feed.json','JSON Feed'],['/sitemap.xml',zh?'站点地图':'Sitemap']].map(([href,name])=>
        <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="hover:underline">{name}</a>)}
    </nav>
  </div>
}
