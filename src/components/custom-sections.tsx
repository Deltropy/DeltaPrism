'use client'
import { isAdminLink } from '@/lib/admin-links'
import { ArticleLink as Link } from '@/components/news/article-link'
import { useOptions } from './site-options'
import { useSite } from './theme-provider'

export function CustomSections({target}: {target: string}) {
  const { s } = useOptions()
  const zh = useSite().locale.startsWith('zh')
  return s.sections?.filter(item => item.target === target).map(item =>
    <section key={item.id} className="mx-auto max-w-5xl border-t border-[var(--line)] px-6 py-12">
      <h2 className="text-3xl font-medium">{(zh && item.headingZh) || item.heading}</h2>
      <p className="my-5 whitespace-pre-line leading-8">{(zh && item.bodyZh) || item.body}</p>
      {item.href && (!s.hideAdminEntry || !isAdminLink(item.href)) && <Link href={item.href} className="text-[var(--accent)] hover:underline">
        {(zh && item.actionZh) || item.action || item.href}
      </Link>}
    </section>)
}
