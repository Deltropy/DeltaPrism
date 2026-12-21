'use client'

import { topics, type Preferences } from '@/lib/subscription-preferences'

export function SubscriptionFields({ value, change, zh }: {
  value: Preferences
  change: (next: Preferences) => void
  zh: boolean
}) {
  return <fieldset className="space-y-3 py-3 text-sm">
    <legend>{zh ? '接收哪些资讯？' : 'Which topics should we send?'}</legend>
    <div className="flex flex-wrap gap-x-5 gap-y-3">
      {topics.map(({slug, labels}) => <label key={slug} className="flex items-center gap-2">
        <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={value.categories.includes(slug)}
          onChange={event => change({ ...value, categories: event.target.checked
            ? [...value.categories, slug] : value.categories.filter(item => item !== slug) })}/>
        {labels[zh ? 'zh-CN' : 'en']}
      </label>)}
    </div>
    {!value.categories.length && <p role="alert">{zh ? '请至少选择一类。' : 'Choose at least one topic.'}</p>}
    <label className="flex items-center gap-2">
      <input type="checkbox" className="size-4 accent-[var(--accent)]" checked={value.featuredOnly}
        onChange={event => change({ ...value, featuredOnly: event.target.checked })}/>
      {zh ? '仅接收所选分类中的置顶文章' : 'Only featured posts in these topics'}
    </label>
    <label className="flex items-center gap-3">
      {zh ? '邮件语言' : 'Email language'}
      <select className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-2" value={value.locale}
        onChange={event => change({ ...value, locale: event.target.value as Preferences['locale'] })}>
        <option value="zh-CN">简体中文</option>
        <option value="zh-TW">繁體中文</option>
        <option value="en">English</option>
      </select>
    </label>
    <p className="text-xs text-[var(--dim)]">{zh
      ? '仅在编辑选择推送时发信。文章缺少所选译文时使用可用语言。'
      : 'Only posts selected by editors are sent. Missing translations fall back to an available language.'}</p>
  </fieldset>
}
