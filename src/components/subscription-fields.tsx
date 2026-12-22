'use client'

import { topics, type Preferences } from '@/lib/subscription-preferences'

export function SubscriptionFields({ value, change, zh }: {
  value: Preferences
  change: (next: Preferences) => void
  zh: boolean
}) {
  return <fieldset className="space-y-4 text-left text-sm">
    <div>
      <legend className="text-sm font-medium text-[var(--ink)]">
        {zh ? '接收哪些资讯？' : 'Which topics should we send?'}
      </legend>
      <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        {topics.map(({slug, labels}) => {
          const checked = value.categories.includes(slug)
          return <label
            key={slug}
            className={
              'flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2.5 transition-colors ' +
              (checked
                ? 'border-[var(--accent)]/60 bg-[var(--accent)]/8 text-[var(--ink)]'
                : 'border-[var(--line)] bg-[var(--surface)] text-[var(--dim)] hover:border-[var(--ink)]/30')
            }
          >
            <input
              type="checkbox"
              className="size-4 shrink-0 accent-[var(--accent)]"
              checked={checked}
              onChange={event => change({ ...value, categories: event.target.checked
                ? [...value.categories, slug] : value.categories.filter(item => item !== slug) })}
            />
            <span className="truncate">{labels[zh ? 'zh-CN' : 'en']}</span>
          </label>
        })}
      </div>
      {!value.categories.length && (
        <p role="alert" className="mt-2 text-xs text-amber-600 dark:text-amber-400">
          {zh ? '请至少选择一类。' : 'Choose at least one topic.'}
        </p>
      )}
    </div>

    <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--panel)]/50 px-3.5 py-2.5 text-sm text-[var(--ink)]">
      <input
        type="checkbox"
        className="size-4 shrink-0 accent-[var(--accent)]"
        checked={value.featuredOnly}
        onChange={event => change({ ...value, featuredOnly: event.target.checked })}
      />
      <span>{zh ? '仅接收所选分类中的置顶文章' : 'Only featured posts in these topics'}</span>
    </label>

    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--panel)]/50 px-3.5 py-2.5">
      <label htmlFor="dp-sub-lang" className="text-sm text-[var(--ink)]">
        {zh ? '邮件语言' : 'Email language'}
      </label>
      <select
        id="dp-sub-lang"
        className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-sm text-[var(--ink)] outline-none focus:border-[var(--accent)]"
        value={value.locale}
        onChange={event => change({ ...value, locale: event.target.value as Preferences['locale'] })}
      >
        <option value="zh-CN">简体中文</option>
        <option value="zh-TW">繁體中文</option>
        <option value="en">English</option>
      </select>
    </div>

    <p className="text-xs leading-relaxed text-[var(--dim)]">{zh
      ? '仅在编辑选择推送时发信。文章缺少所选译文时使用可用语言。'
      : 'Only posts selected by editors are sent. Missing translations fall back to an available language.'}</p>
  </fieldset>
}
