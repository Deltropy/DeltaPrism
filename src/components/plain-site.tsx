'use client'

import { HomeBlocks } from './home/home-blocks'
import { AnnouncementBanner } from '@/components/home/announcement-banner'
import type { PublicAnnouncement } from '@/lib/announcements'

import { productPath } from '@/lib/products'
import { isAdminLink } from '@/lib/admin-links'
import { ArticleLink as Link } from '@/components/news/article-link'
import { Preferences } from './preferences'
import { CommandSearch } from './command-search'
import { useOptions } from './site-options'
import { useSite } from './theme-provider'
import { SubscribeBand } from './subscribe-band'
import type { EditorialPost } from '@/lib/content/posts'

export function PlainHeader() {
  const { s, products } = useOptions()
  const { locale, resolvedTheme } = useSite()
  const zh = locale.startsWith('zh')
  const logo = resolvedTheme === 'dark' && s.darkLogo || s.logo
  return <header className="plain-header mx-auto flex max-w-6xl flex-wrap items-center gap-5 px-6 py-5">
    <Link href="/" className="mr-auto flex items-center gap-3 text-xl font-medium">
      {logo && <img alt="" src={logo} className="h-8"/>}{s.organization || 'My Site'}
    </Link>
    {s.links?.map(item => item.href && !item.hidden && (!s.hideAdminEntry || !isAdminLink(item.href)) && !['/news','/organization/members'].includes(item.href) && <Link key={item.id} href={item.href}>{zh && item.zh || item.en}</Link>)}
    {s.nav_products !== false && products.map(p=><Link key={p.slug} href={productPath(p.slug)}>{p.name}</Link>)}
    {s.nav_organization !== false && <details className="relative">
      <summary className="cursor-pointer">{zh ? '组织' : 'Organization'}</summary>
      <Link className="absolute z-10 mt-3 rounded-xl bg-[var(--surface)] p-4 shadow-lg whitespace-nowrap" href="/organization/members">{zh ? '成员' : 'Members'}</Link>
    </details>}
    {s.newsroom !== false && <Link href="/news">{zh ? '新闻' : 'News'}</Link>}
    <CommandSearch demo={false}/>
    <Preferences/>
  </header>
}

export function PlainHome({ posts, notices }: { posts: EditorialPost[]; notices: PublicAnnouncement[] }) {
  const { s, copy } = useOptions()
  const zh = useSite().locale.startsWith('zh')
  const lang = zh ? 'zh' : 'en'
  return <main className="relative mx-auto min-h-screen max-w-6xl px-6 pb-24">
    <AnnouncementBanner notices={notices}/>
    <HomeBlocks style="classic" blocks={{brand:<section className="py-24">
      <h1 className="dp-display text-6xl">{copy('headline') || s.title || s.organization || 'My Site'}</h1>
      <p className="mt-6 text-2xl">{copy('tagline') || s.description}</p>
      <p className="mt-4">{copy('mission')}</p>
      {s.heroImage && <img className="mt-8 w-full rounded-2xl" src={s.heroImage} alt=""/>}
    </section>,
    news:s.showNews !== false && <section className="mb-16">
      <h2 className="mb-6 text-3xl">{copy('briefing') || (zh ? '最新文章' : 'Latest posts')}</h2>
      {!posts.length && <p>{zh ? '暂时还没有文章。' : 'No posts yet.'}</p>}
      {posts.slice(0,s.postCount || 4).map(post => <Link key={post.slug} href={'/news/'+post.slug}
        className="block border-t border-[var(--line)] py-7 hover:text-[var(--accent)]">
        <time>{post.publishedAt}</time><h3 className="my-2 text-2xl">{post.title[lang]}</h3>{post.excerpt[lang]}
      </Link>)}
    </section>,
    subscribe:s.showSubscribe !== false && <SubscribeBand/>,
    }}/>
  </main>
}
