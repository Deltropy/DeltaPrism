'use client'

import { useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { ArrowUpRight, Check, LockKeyhole } from 'lucide-react'
import { ProductPreview } from './product-preview'
import { useSite } from '../theme-provider'
import type { ProductKind } from './product-tour'

const MarkdownArticle = dynamic(() => import('../news/markdown').then(mod => mod.MarkdownArticle))
const notes = [
  ['lease.md', 'v2', 'The lease timeout is 60 seconds.'],
  ['lease.md', 'v1', 'The lease timeout is 30 seconds.'],
  ['client.md', 'v1', 'Retry a failed request up to three times.'],
  ['network.md', 'v1', 'The connection timeout is 5 seconds.'],
]

function LocalSearch({zh}: {zh: boolean}) {
  const [query, setQuery] = useState('lease')
  const rows = notes.filter(row => row.join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  return <div className="rounded-2xl bg-[#03171d] p-5 font-mono text-sm text-cyan-100 sm:p-10">
    <div className="flex flex-wrap gap-3 text-xs">
      {['lease','timeout','retry'].map(word => <button key={word} onClick={() => setQuery(word)}
        className="rounded border border-white/25 px-3 py-2 hover:bg-white/10">{word}</button>)}
    </div>
    <label className="my-7 flex flex-wrap items-baseline gap-2 text-base text-emerald-300">
      $ deltarag search
      <input type="search" value={query} onChange={e => setQuery(e.target.value)}
        aria-label={zh ? '搜索示例' : 'Search sample'} className="min-w-0 flex-1 border-b border-emerald-300/50 px-1 text-white" />
    </label>
    <div aria-live="polite">
      {rows.map(([name, version, text]) => <div key={name+version} className="border-t border-white/15 py-4">
        <p className="mb-1 text-xs text-cyan-300">{name} · {version}</p>{text}
      </div>)}
      {!rows.length && (zh ? '没有匹配项，试试 timeout。' : 'No matches. Try timeout.')}
    </div>
  </div>
}

function Membership({zh}: {zh: boolean}) {
  const [team,setTeam] = useState(0)
  const [write,setWrite] = useState(false)
  const teams=zh ? ['设计组','工程组'] : ['Design','Engineering']
  return <>
    <div className="mb-6"><ProductPreview kind="seed" onTeam={setTeam}/></div>
    <div className="rounded-3xl bg-[#10352d] p-6 text-white sm:p-10">
    <div className="flex flex-wrap items-center gap-2">
      <strong>{zh?'新成员加入':'New member joins'} · {teams[team]}</strong>
      <label className="flex items-center gap-2 py-2 sm:ml-auto">
        <input type="checkbox" className="size-4 accent-lime-300" checked={write} onChange={e=>setWrite(e.target.checked)} />
        {zh?'允许编辑':'Allow editing'}
      </label>
    </div>
    <div className="mt-8 grid gap-4 sm:grid-cols-2" aria-live="polite">
      {teams.map((name,i)=>{
        const Icon=i===team?Check:LockKeyhole
        return <div key={name} className="rounded-2xl border border-white/15 bg-white/5 p-6">
          <Icon className={i===team?'text-lime-200':'opacity-50'}/>
          <p className="mt-12 text-xl">{name} · {zh?'工单':'Tickets'}</p>
          <p className="mt-1 text-sm text-white/75">{i!==team?(zh?'无权访问':'No access'):
            write?(zh?'可读写':'Read and write'):(zh?'只读':'Read only')}</p>
        </div>
      })}
    </div>
  </div></>
}

function Draft({zh}: {zh:boolean}) {
  const [draft,setSource]=useState<string>()
  const source=draft ?? [
    zh?'## 本周更新':'## This week',
    zh?'**示例** · 翻译进度':'**Example** · Translation progress',
    '```metrics\n'+JSON.stringify([{label:'English',value:100,suffix:'%'},{label:'中文',value:80,suffix:'%'}],null,2)+'\n```',
    zh?'| 语言 | 已完成 |\n| --- | ---: |\n| English | 10 / 10 |\n| 中文 | 8 / 10 |':'| Language | Complete |\n| --- | ---: |\n| English | 10 / 10 |\n| 中文 | 8 / 10 |',
  ].join('\n\n')
  return <div className="grid gap-px overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--line)] md:grid-cols-2">
    <textarea aria-label="Markdown" maxLength={4000} value={source} onChange={e=>setSource(e.target.value)}
      className="min-h-64 resize-y bg-[var(--panel)] p-6 font-mono text-sm leading-7 focus:outline-offset-[-3px]" />
    <div className="dp-paper min-w-0 overflow-auto bg-[var(--surface)] p-6">
      <MarkdownArticle source={source} />
    </div>
  </div>
}

export function Playground({kind}: {kind:ProductKind}) {
  const [ready,setReady] = useState(false)
  useEffect(() => { setReady(true) }, [])
  const zh=useSite().locale.startsWith('zh')
  const [title,detail]={
    cli: zh?['在修订记录里搜一句话','输入关键词筛选四条示例记录。这个演示只做浏览器内的文本匹配。']:
      ['Find a line across revisions','Filter four sample entries by keyword. This example matches text in your browser.'],
    seed: zh?['同一个人，在两个工作区能做什么？','先切换团队，看看 Kai Chen 的角色如何变化。再用下方的工单权限模拟器，试试只读成员和可编辑成员各自能做什么。']:
      ['One person, two workspace roles','Switch teams to compare Kai Chen’s roles. Then simulate ticket access for a viewer or a member below.'],
    prism: zh?['试写一篇更新','编辑 Markdown，预览文章。内容只保留在当前页面。']:
      ['Write a release note','Edit the Markdown to preview your article. Your draft stays on this page.'],
  }[kind]
  return <section className="dp-play mx-auto max-w-[1180px] px-5 pb-20 sm:px-8">
    <h2 className="dp-display text-3xl font-medium sm:text-5xl">{title}</h2>
    <p className="my-6 leading-relaxed text-[var(--dim)]">{detail}</p>
    <fieldset disabled={!ready} className="min-w-0">
      {kind==='cli'?<LocalSearch zh={zh}/>:kind==='seed'?<Membership zh={zh}/>:<Draft zh={zh}/>}
    </fieldset>
    <Link href={'/developers/'+kind} className="mt-6 inline-flex items-center gap-2 font-medium hover:underline">
      {zh?'阅读开发者指南':'Read the developer guide'}<ArrowUpRight size={17}/>
    </Link>
  </section>
}
