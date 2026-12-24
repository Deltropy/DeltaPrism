'use client'

import { HomeBlocks } from './home-blocks'
import Link from 'next/link'
import { siteTitle } from '@/lib/site-metadata'
import { heroText } from '@/config/hero'
import { useSite } from '../theme-provider'
import { useOptions } from '../site-options'
import { Briefing } from '../news/briefing'
import { SubscribeBand } from '../subscribe-band'
import { HomeResearch } from './home-research'
import { TileArt } from './tile-art'
import { AnnouncementBanner } from './announcement-banner'
import { newProductLabel, productPath, safeProductLink } from '@/lib/products'
import { isAdminLink } from '@/lib/admin-links'
import type { PublicAnnouncement } from '@/lib/announcements'
import type { EditorialPost } from '@/lib/content/posts'
import './tile-home.css'

const captions:Record<string,[string,string]> = {
  deltarag:['每一次引用，都能回到当时的原文。','Find the exact passage, even after a revision.'],
  cli:['在终端里，检索每个版本。','Search every revision from your terminal.'],
  argus:['持续跟踪你关心的问题。','Stay up to date on the questions that matter.'],
  deltaseed:['从一个账号，到整个团队。','From a single account to a whole team.'],
  deltaprism:['让每一款产品，都有自己的舞台。','A home for every product you build.'],
}

export function TileHome({posts,notices,preset,covers}:{
  posts:EditorialPost[];notices:PublicAnnouncement[];preset:boolean;covers:Record<string,string>
}) {
  const {s,products,copy}=useOptions()
  const {locale}=useSite()
  const zh=locale.startsWith('zh')
  const rows=s.showProducts===false?[]:[...products]
  // Keep the site's navigation and custom catalog ordering independent of the tile layout.
  if(preset && rows.map(p=>p.slug).join(',')==='deltarag,cli,argus,deltaseed,deltaprism'){
    ;[rows[1],rows[4]]=[rows[4],rows[1]]
  }
  const heading=copy('headline') || siteTitle(s,locale,preset)
  return <main className="tile-home" id="top">
    <AnnouncementBanner notices={notices}/>
    <HomeBlocks style="tiles" blocks={{
    products:rows.length>0 && <section className="tile-products" aria-label={zh?'产品':'Products'}>
      {rows.map((product,i)=>{
        const {slug,name}=product
        const url=safeProductLink(product.url)
        const extra=url && !url.startsWith('#') && !(s.hideAdminEntry && isAdminLink(url)) && url!==productPath(slug)
        const summary=(zh && product.summaryZh) || product.summary || product.summaryZh || (preset && captions[slug]?.[zh?0:1])
        const cover=safeProductLink(covers[slug])
        return <article className="tile-product" key={slug} data-slug={slug}>
          <div className="tile-intro">
            {product.isNew && <span className="tile-new">{newProductLabel(locale)}</span>}
            <h2>{name}</h2>
            {summary && <p>{summary}</p>}
            <div className="tile-links">
              <Link href={productPath(slug)} aria-label={(zh?'进一步了解 ':'Learn more about ')+name}>{zh?'进一步了解':'Learn more'}</Link>
              {extra && <Link href={url}>{(zh && product.actionZh) || product.action || (zh?'访问网站':'Visit website')}</Link>}
            </div>
          </div>
          <div className="tile-visual" aria-hidden="true"><TileArt {...{slug,cover,zh}}/></div>
        </article>
      })}
    </section>,
    brand:<section className="tile-brand">
      <h1>{heading}</h1>
      <p>{copy('tagline') || (preset ? heroText[locale][0] : s.description)}</p>
      <div>{copy('mission') || (preset && heroText[locale][1])}</div>
      {s.heroImage && <img alt="" src={s.heroImage}/>}
      {preset && <Link href="/organization">{zh?'了解我们':'About us'} ↗</Link>}
    </section>,
    news:<Briefing posts={posts}/>,
    research:preset && s.showResearch!==false && <HomeResearch isZh={zh}/>,
    subscribe:s.showSubscribe!==false && <section className="tile-subscribe"><SubscribeBand/></section>,
    }}/>
  </main>
}
