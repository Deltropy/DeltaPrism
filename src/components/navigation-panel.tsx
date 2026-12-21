import { motion, useIsPresent, useReducedMotion } from 'motion/react'
import { ArticleLink as Link } from '@/components/news/article-link'
import type { NavGroupConfig } from '@/config/site'
import { navigationPanel } from '@/lib/navigation'
import { useSite } from './theme-provider'

export function NavigationPanel({ group, close }: { group: NavGroupConfig; close: () => void }) {
  const { locale } = useSite()
  const present = useIsPresent()
  const reduced = useReducedMotion()
  const zh = locale.startsWith('zh')
  const lang = zh ? 'zh' : 'en'
  const { primary, secondaryItems, showSecondary } = navigationPanel(group)
  const labels = {
    research: zh ? '精选研究' : 'Selected studies',
    products: zh ? '更多产品信息' : 'Product resources',
    developers: zh ? '版本与工具' : 'Releases and tools',
    organization: zh ? '更多入口' : 'More',
    business: '',
    newsroom: zh ? '专题' : 'Topics',
  }
  return (
    <motion.div inert={!present} initial={reduced ? false : { clipPath: 'inset(0% 0% 100% 0%)' }} animate={{ clipPath: 'inset(0% 0% 0% 0%)' }}
      exit={{ clipPath: 'inset(0% 0% 100% 0%)' }}
      transition={{ duration: reduced ? 0 : .34, ease: [.45, 0, .15, 1] }}
      style={{ pointerEvents: present ? 'auto' : 'none' }} id={`nav-${group.id}`} className="dp-panel" data-lenis-prevent onMouseMove={e => { if (e.target === e.currentTarget) close() }}>
      <div className="dp-panel-inner" key={group.id}>
        <div>
          <p>{zh ? '探索' : 'Explore '}{group.label[locale]}</p>
          {primary.map(item => (
            <Link key={item.href} href={item.href} onClick={close} className="dp-major">
              {item.label[lang]}
            </Link>
          ))}
        </div>
        {showSecondary && <div>
          <p>{labels[group.id]}</p>
          {secondaryItems.map(item => (
            <Link key={item.href} href={item.href} onClick={close}>{item.label[lang]}</Link>
          ))}
          {group.id === 'products' && <>
            <Link href="/news?category=product" onClick={close}>{zh ? '产品动态' : 'Product news'}</Link>
            <Link href="/changelog" onClick={close}>{zh ? '更新日志' : 'Changelog'}</Link>
          </>}
        </div>}
      </div>
    </motion.div>
  )
}
